import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { markLessonCompleted } from "@/lib/progress";

const bodySchema = z.object({
  lessonId: z.string().min(1),
  completed: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Пользователь не найден" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Некорректные данные" }, { status: 400 });
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: parsed.data.lessonId },
    select: { id: true },
  });
  if (!lesson) {
    return NextResponse.json({ ok: false, error: "Урок не найден" }, { status: 404 });
  }

  if (parsed.data.completed) {
    await markLessonCompleted({ userId: user.id, lessonId: lesson.id });
  } else {
    await prisma.progress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
      create: {
        userId: user.id,
        lessonId: lesson.id,
        completed: false,
        completedAt: null,
      },
      update: {
        completed: false,
        completedAt: null,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
