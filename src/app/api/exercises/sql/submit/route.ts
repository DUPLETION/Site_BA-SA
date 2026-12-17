import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseExercisePayload } from "@/lib/lesson-content";
import { clamp } from "@/lib/utils";

const submitSchema = z.object({
  lessonId: z.string().min(1),
  sql: z.string().max(20_000).optional().default(""),
  score: z.number().min(0).max(100),
  exact: z.boolean().optional().default(false),
  feedback: z.string().max(2_000).optional().default(""),
  durationSec: z.number().int().min(0).max(10_000).optional(),
  actualColumns: z.array(z.string().max(200)).max(100).optional().default([]),
  actualRows: z.array(z.array(z.string().max(500)).max(100)).max(500).optional().default([]),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Пользователь не найден" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Некорректные данные результата" }, { status: 400 });
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: parsed.data.lessonId },
    select: { id: true, type: true, payload: true },
  });

  if (!lesson || lesson.type !== "exercise") {
    return NextResponse.json({ ok: false, error: "Тренажер не найден" }, { status: 404 });
  }

  const exercise = parseExercisePayload(lesson.payload);
  if (!exercise || exercise.kind !== "sql") {
    return NextResponse.json(
      { ok: false, error: "Этот тренажер не является SQL-песочницей" },
      { status: 400 }
    );
  }

  const score = Math.round(clamp(parsed.data.score, 0, 100));
  const passPercent = exercise.passPercent ?? 70;
  const passed = score >= passPercent;
  const details = {
    kind: "sql",
    score,
    exact: parsed.data.exact,
    passed,
    passPercent,
    feedback: parsed.data.feedback,
    durationSec: parsed.data.durationSec ?? null,
    sql: parsed.data.sql,
    actual: {
      columns: parsed.data.actualColumns,
      rows: parsed.data.actualRows,
    },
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
      // Do not reset a previously passed lesson if a later attempt fails.
      completed: passed ? true : undefined,
      score,
      details: JSON.stringify(details),
      completedAt: passed ? new Date() : undefined,
    },
  });

  return NextResponse.json({ ok: true, score, passed, passPercent });
}
