import { z } from "zod";
import { artifactSchemas, type ArtifactSchemaName } from "@/lib/validators/exercise";

export type ArtifactIssue = {
  path: string;
  message: string;
  code: string;
};

export type ArtifactValidation = {
  valid: boolean;
  score: number;
  issues: ArtifactIssue[];
  message: string;
};

export function validateArtifact(
  schemaName: ArtifactSchemaName,
  value: unknown
): ArtifactValidation {
  const schema = artifactSchemas[schemaName] as z.ZodTypeAny;
  const parsed = schema.safeParse(value);

  if (parsed.success) {
    return {
      valid: true,
      score: 100,
      issues: [],
      message: "Артефакт соответствует схеме. Все обязательные поля заполнены.",
    };
  }

  const issues = parsed.error.issues.map((issue) => ({
    path: formatIssuePath(issue.path),
    message: issue.message,
    code: issue.code,
  }));

  // Deterministic, forgiving rubric: every validation error costs 10 points.
  const score = Math.max(0, 100 - issues.length * 10);

  return {
    valid: false,
    score,
    issues,
    message: `Найдено ошибок: ${issues.length}. Оценка снижена на ${issues.length * 10} баллов.`,
  };
}

export function formatIssuePath(path: Array<string | number>): string {
  if (!path.length) return "документ";
  return path.map((segment) => String(segment)).join(".");
}

export function parseFailure(message: string): ArtifactValidation {
  return {
    valid: false,
    score: 0,
    issues: [
      {
        path: "format",
        message,
        code: "parse",
      },
    ],
    message: "Не удалось разобрать документ. Исправьте синтаксис и попробуйте снова.",
  };
}
