import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseQuizPayload } from "@/lib/lesson-content";

const submitSchema = z.object({
  lessonId: z.string().min(1),
  answers: z.record(z.array(z.string())),
  durationSec: z.number().int().min(0).max(60 * 60 * 3).optional(),
});

function normalize(ids: string[]) {
  return [...new Set(ids)].sort();
}

function sameSet(a: string[], b: string[]) {
  const aa = normalize(a);
  const bb = normalize(b);
  if (aa.length !== bb.length) return false;
  return aa.every((v, i) => v === bb[i]);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Пользователь не найден" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Некорректные данные ответа" }, { status: 400 });
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: parsed.data.lessonId },
    select: { id: true, type: true, payload: true },
  });

  if (!lesson || lesson.type !== "test") {
    return NextResponse.json({ ok: false, error: "Тест не найден" }, { status: 404 });
  }

  const quiz = parseQuizPayload(lesson.payload);
  if (!quiz) {
    return NextResponse.json(
      { ok: false, error: "Конфигурация теста повреждена или отсутствует" },
      { status: 500 }
    );
  }

  let correctAnswers = 0;
  const questionResults: Record<
    string,
    {
      correct: boolean;
      selectedOptionIds: string[];
      correctOptionIds: string[];
      explanation?: string;
    }
  > = {};

  for (const question of quiz.questions) {
    const selected = parsed.data.answers[question.id] ?? [];
    const correct = sameSet(selected, question.correctOptionIds);
    if (correct) correctAnswers += 1;
    questionResults[question.id] = {
      correct,
      selectedOptionIds: normalize(selected),
      correctOptionIds: normalize(question.correctOptionIds),
      explanation: question.explanation,
    };
  }

  const totalQuestions = quiz.questions.length;
  const percentage = totalQuestions === 0 ? 0 : Math.round((correctAnswers / totalQuestions) * 100);
  const passed = percentage >= quiz.passPercent;

  await prisma.$transaction([
    prisma.testResult.create({
      data: {
        userId: user.id,
        lessonId: lesson.id,
        correctAnswers,
        totalQuestions,
        percentage,
        durationSec: parsed.data.durationSec,
        answers: JSON.stringify({
          submitted: parsed.data.answers,
          questionResults,
          passed,
        }),
      },
    }),
    prisma.progress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
      create: {
        userId: user.id,
        lessonId: lesson.id,
        completed: passed,
        score: percentage,
        details: JSON.stringify({
          kind: "quiz",
          correctAnswers,
          totalQuestions,
          passed,
          passPercent: quiz.passPercent,
          durationSec: parsed.data.durationSec ?? null,
        }),
        completedAt: passed ? new Date() : null,
      },
      update: {
        // Keep completion if already passed before; always refresh score/details.
        completed: passed ? true : undefined,
        score: percentage,
        details: JSON.stringify({
          kind: "quiz",
          correctAnswers,
          totalQuestions,
          passed,
          passPercent: quiz.passPercent,
          durationSec: parsed.data.durationSec ?? null,
        }),
        completedAt: passed ? new Date() : undefined,
      },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    score: percentage,
    correctAnswers,
    totalQuestions,
    passed,
    passPercent: quiz.passPercent,
    questionResults,
  });
}
