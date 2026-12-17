import { prisma } from "@/lib/prisma";
import type { ModuleProgress, ProgressSummary } from "@/types";

export async function getCourseProgress(userId: string, courseId: string): Promise<{
  summary: ProgressSummary;
  modules: ModuleProgress[];
}> {
  const modules = await prisma.module.findMany({
    where: { courseId },
    orderBy: { order: "asc" },
    include: {
      lessons: {
        select: {
          id: true,
          progress: {
            where: { userId, completed: true },
            select: { id: true },
          },
        },
      },
    },
  });

  const moduleProgress: ModuleProgress[] = modules.map((m) => {
    const totalLessons = m.lessons.length;
    const completedLessons = m.lessons.filter((l) => l.progress.length > 0).length;
    const percent = totalLessons === 0 ? 0 : (completedLessons / totalLessons) * 100;
    return {
      moduleId: m.id,
      moduleTitle: m.title,
      totalLessons,
      completedLessons,
      percent,
    };
  });

  const totalLessons = moduleProgress.reduce((s, m) => s + m.totalLessons, 0);
  const completedLessons = moduleProgress.reduce((s, m) => s + m.completedLessons, 0);
  const percent = totalLessons === 0 ? 0 : (completedLessons / totalLessons) * 100;

  return {
    summary: { totalLessons, completedLessons, percent },
    modules: moduleProgress,
  };
}

export async function markLessonCompleted(opts: {
  userId: string;
  lessonId: string;
  score?: number;
  details?: unknown;
}) {
  const { userId, lessonId, score, details } = opts;
  return prisma.progress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    create: {
      userId,
      lessonId,
      completed: true,
      score,
      details: details === undefined ? undefined : JSON.stringify(details),
      completedAt: new Date(),
    },
    update: {
      completed: true,
      score,
      details: details === undefined ? undefined : JSON.stringify(details),
      completedAt: new Date(),
    },
  });
}
