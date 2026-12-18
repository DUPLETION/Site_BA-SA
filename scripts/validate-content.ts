import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import initSqlJs from "sql.js";
import { quizPayloadSchema } from "../src/lib/validators/quiz";
import { exercisePayloadSchema } from "../src/lib/validators/exercise";
import { parseArtifactText } from "../src/lib/artifact-parse";

async function main() {
  const root = resolve(process.cwd());
  const seedPath = resolve(root, "prisma/seed.ts");
  const genPath = resolve(root, "scripts/__seed-data.gen.ts");

  let source = readFileSync(seedPath, "utf8");
  source = source.replace('import { PrismaClient } from "@prisma/client";\n', "");
  source = source.replace("const prisma = new PrismaClient();", "const prisma = {} as any;");
  const mainIndex = source.indexOf("\nmain()\n");
  if (mainIndex < 0) throw new Error("main() invocation not found in seed.ts");
  source = source.slice(0, mainIndex) + "\nexport { modules };\n";
  writeFileSync(genPath, source, "utf8");

  try {
    const mod = (await import(/* webpackIgnore: true */ pathToFileURL(genPath).href)) as {
      modules: Array<{
        title: string;
        lessons: Array<{
          title: string;
          type: string;
          payload?: string;
        }>;
      }>;
    };
    const modules = mod.modules;
    const SQL = await initSqlJs();
    let lessons = 0;
    let quizzes = 0;
    let exercises = 0;
    const problems: string[] = [];

    for (const mod of modules) {
      for (const lesson of mod.lessons) {
        lessons += 1;
        const where = `${mod.title} / ${lesson.title}`;
        if (!["lecture", "test", "exercise"].includes(lesson.type)) {
          problems.push(`${where}: unknown lesson type ${lesson.type}`);
        }
        if (!lesson.payload) continue;

        let payload: unknown;
        try {
          payload = JSON.parse(lesson.payload);
        } catch (error) {
          problems.push(`${where}: payload is not valid JSON (${String(error)})`);
          continue;
        }

        if (lesson.type === "test") {
          quizzes += 1;
          const parsed = quizPayloadSchema.safeParse(payload);
          if (!parsed.success) {
            problems.push(`${where}: quiz schema failed: ${JSON.stringify(parsed.error.issues.slice(0, 3))}`);
            continue;
          }
          for (const q of parsed.data.questions) {
            const optionIds = new Set(q.options.map((o) => o.id));
            const bad = q.correctOptionIds.filter((id) => !optionIds.has(id));
            if (bad.length) problems.push(`${where}: question ${q.id} has unknown correct ids: ${bad.join(",")}`);
            if (q.correctOptionIds.length > 1 && !q.multiple) {
              problems.push(`${where}: question ${q.id} has ${q.correctOptionIds.length} correct options but multiple is not set`);
            }
          }
        } else if (lesson.type === "exercise") {
          exercises += 1;
          const parsed = exercisePayloadSchema.safeParse(payload);
          if (!parsed.success) {
            problems.push(`${where}: exercise schema failed: ${JSON.stringify(parsed.error.issues.slice(0, 3))}`);
            continue;
          }
          const ex = parsed.data;
          if (ex.kind === "sql") {
            const db = new SQL.Database();
            try {
              db.run(ex.initSql);
              const expected = db.exec(ex.solutionSql);
              if (!expected.length || !expected[0].values.length) {
                problems.push(`${where}: solutionSql returns no rows`);
              }
            } catch (error) {
              problems.push(`${where}: SQL execution failed: ${String(error)}`);
            } finally {
              db.close();
            }
          } else {
            for (const [label, text] of [
              ["template", ex.template],
              ["exampleSolution", ex.exampleSolution ?? ""],
            ] as const) {
              if (!text) continue;
              const parsedText = parseArtifactText(text, "json");
              if (!parsedText.ok) problems.push(`${where}: ${label} is not valid JSON: ${parsedText.issue.message}`);
            }
          }
        }
      }
    }

    console.log(JSON.stringify({ modules: modules.length, lessons, quizzes, exercises, problems }, null, 2));
    if (problems.length) process.exitCode = 1;
  } finally {
    try {
      unlinkSync(genPath);
    } catch {
      /* ignore */
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});