import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseExercisePayload } from "@/lib/lesson-content";
import { parseFailure, validateArtifact } from "@/lib/artifact-check";
import { parseArtifactText, type ArtifactFormat } from "@/lib/artifact-parse";
import { clamp } from "@/lib/utils";

const submitSchema = z.object({
  lessonId: z.string().min(1),
  format: z.enum(["json", "yaml"]).default("json"),
  text: z.string().max(20_000),
  durationSec: z.number().int().min(0).max(10_000).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Пользователь не найден" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Некорректные данные артефакта" }, { status: 400 });
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: parsed.data.lessonId },
    select: { id: true, type: true, payload: true },
  });

  if (!lesson || lesson.type !== "exercise") {
    return NextResponse.json({ ok: false, error: "Тренажер не найден" }, { status: 404 });
  }

  const exercise = parseExercisePayload(lesson.payload);
  if (!exercise || exercise.kind !== "artifact") {
    return NextResponse.json(
      { ok: false, error: "Этот тренажер не является тренажером артефактов" },
      { status: 400 }
    );
  }

  const format = parsed.data.format as ArtifactFormat;
  const document = parseArtifactText(parsed.data.text, format);
  const validation = document.ok
    ? validateArtifact(exercise.schemaName, document.value)
    : parseFailure(document.issue.message);

  const passPercent = exercise.passPercent ?? 70;
  const score = Math.round(clamp(validation.score, 0, 100));
  const passed = validation.valid && score >= passPercent;

  const details = {
    kind: "artifact",
    schemaName: exercise.schemaName,
    score,
    valid: validation.valid,
    passed,
    passPercent,
    format,
    issues: validation.issues,
    durationSec: parsed.data.durationSec ?? null,
    text: parsed.data.text,
    checkedAt: new Date().toISOString(),
  };

  await prisma.progress.upsert({
    where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    create: {
      userId: user.id,
      lessonId: lesson.id,
      completed: passed,
      score,
      details: JSON.stringify(details),
      completedAt: passed ? new Date() : null,
    },
    update: {
      completed: passed ? true : undefined,
      score,
      details: JSON.stringify(details),
      completedAt: passed ? new Date() : undefined,
    },
  });

  return NextResponse.json({
    ok: true,
    valid: validation.valid,
    score,
    passed,
    passPercent,
    issues: validation.issues,
    message: validation.message,
  });
}
