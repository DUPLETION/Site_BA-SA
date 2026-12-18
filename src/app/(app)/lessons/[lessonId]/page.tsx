import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2, Clock, FlaskConical, ListChecks } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { parseExercisePayload, parseQuizPayload } from "@/lib/lesson-content";
import { MarkdownContent } from "@/components/lesson/markdown-content";
import { LessonCompleteButton } from "@/components/lesson/lesson-complete-button";
import { CompleteOnNavigateLink } from "@/components/lesson/complete-on-navigate-link";
import { QuizRunner } from "@/components/quiz/quiz-runner";
import { SqlTrainer } from "@/components/trainers/sql-trainer";
import { ArtifactTrainer } from "@/components/trainers/artifact-trainer";
import { cn, formatPercent } from "@/lib/utils";

export default async function LessonPage({
  params,
}: {
  params: { lessonId: string };
}) {
  const user = await getCurrentUser();
  const lesson = await prisma.lesson.findUnique({
    where: { id: params.lessonId },
    include: {
      module: {
        include: {
          course: { select: { id: true, title: true } },
          lessons: {
            orderBy: { order: "asc" },
            select: { id: true, title: true, type: true, order: true },
          },
        },
      },
    },
  });

  if (!lesson) notFound();

  const progress = user
    ? await prisma.progress.findUnique({
        where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
      })
    : null;

  const quiz = lesson.type === "test" ? parseQuizPayload(lesson.payload) : null;
  const exercise = lesson.type === "exercise" ? parseExercisePayload(lesson.payload) : null;

  const siblings = lesson.module.lessons;
  const index = siblings.findIndex((l) => l.id === lesson.id);
  const prev = index > 0 ? siblings[index - 1] : null;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>К курсу</span>
        </Link>
        <div className="text-xs text-slate-500">
          Урок {index + 1} из {siblings.length}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="min-w-0 rounded-2xl border bg-white p-4 shadow-sm sm:p-6">
          <div className="border-b pb-4">
            <p className="text-xs font-medium text-slate-500">
              {lesson.module.course.title} · {lesson.module.title}
            </p>
            <div className="mt-2 flex flex-wrap items-start gap-2 gap-y-3">
              <h1 className="min-w-0 flex-1 text-2xl font-bold tracking-tight text-slate-900">
                {lesson.title}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                <LessonTypeIcon type={lesson.type} />
                {lessonTypeLabel(lesson.type)}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {lesson.durationMin ? `${lesson.durationMin} мин` : "Время не указано"}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                  progress?.completed
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {progress?.completed ? "Пройдено" : "Не пройдено"}
                {typeof progress?.score === "number" ? ` · ${progress.score}%` : ""}
              </span>
            </div>
          </div>

          {lesson.type === "lecture" && (
            <div className="mt-5 space-y-6">
              <MarkdownContent content={lesson.content || "_Контент лекции пока не добавлен._"} />
              <div className="border-t pt-4">
                <p className="mb-3 text-sm text-slate-600">
                  Когда закончите чтение, отметьте урок как пройденный — прогресс сохранится в SQLite.
                </p>
                <LessonCompleteButton lessonId={lesson.id} initialCompleted={!!progress?.completed} />
              </div>
            </div>
          )}

          {lesson.type === "test" && (
            <div className="mt-5 space-y-6">
              {lesson.content && <MarkdownContent content={lesson.content} />}
              {quiz ? (
                <QuizRunner
                  lessonId={lesson.id}
                  quiz={quiz}
                  initialCompleted={!!progress?.completed}
                  initialScore={progress?.score ?? null}
                />
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Не удалось загрузить тест: payload отсутствует или имеет неверный формат.
                </div>
              )}
            </div>
          )}

          {lesson.type === "exercise" && (
            <div className="mt-5 space-y-4">
              {lesson.content && <MarkdownContent content={lesson.content} />}
              {exercise ? (
                exercise.kind === "sql" ? (
                  <SqlTrainer
                    lessonId={lesson.id}
                    exercise={exercise}
                    initialScore={progress?.score ?? null}
                    initialCompleted={!!progress?.completed}
                  />
                ) : (
                  <ArtifactTrainer
                    lessonId={lesson.id}
                    exercise={exercise}
                    initialScore={progress?.score ?? null}
                    initialCompleted={!!progress?.completed}
                  />
                )
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Конфигурация тренажера отсутствует или имеет неверный формат.
                </div>
              )}
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            {prev ? (
              <Link
                href={`/lessons/${prev.id}`}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                ← Предыдущий урок
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <CompleteOnNavigateLink
                lessonId={lesson.id}
                markComplete={lesson.type === "lecture" && !progress?.completed}
                href={`/lessons/${next.id}`}
                className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Следующий урок →
              </CompleteOnNavigateLink>
            ) : (
              <CompleteOnNavigateLink
                lessonId={lesson.id}
                markComplete={lesson.type === "lecture" && !progress?.completed}
                href="/progress"
                className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                К моему прогрессу
              </CompleteOnNavigateLink>
            )}
          </div>
        </article>

        <aside className="space-y-4">
          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Уроки модуля</h2>
            <p className="mt-1 text-xs text-slate-500">{lesson.module.title}</p>
            <ul className="mt-3 space-y-1">
              {siblings.map((l, i) => {
                const active = l.id === lesson.id;
                return (
                  <li key={l.id}>
                    <Link
                      href={`/lessons/${l.id}`}
                      className={cn(
                        "flex items-start gap-2 rounded-lg px-2.5 py-2 text-sm transition",
                        active ? "bg-blue-50 text-primary" : "text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      <span className="mt-0.5 w-5 shrink-0 text-xs text-slate-400">{i + 1}.</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{l.title}</span>
                        <span className="block text-[11px] text-slate-500">{lessonTypeLabel(l.type)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Прогресс по уроку</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600">Статус</span>
                <span className={cn("font-medium", progress?.completed ? "text-emerald-700" : "text-slate-900")}>
                  {progress?.completed ? "Пройден" : "В процессе"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600">Результат</span>
                <span className="font-medium text-slate-900">
                  {typeof progress?.score === "number" ? formatPercent(progress.score) : "—"}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function lessonTypeLabel(type: string) {
  switch (type) {
    case "lecture":
      return "Лекция";
    case "test":
      return "Тест";
    case "exercise":
      return "Тренажер";
    default:
      return type;
  }
}

function LessonTypeIcon({ type }: { type: string }) {
  if (type === "test") return <ListChecks className="h-3.5 w-3.5" />;
  if (type === "exercise") return <FlaskConical className="h-3.5 w-3.5" />;
  return <BookOpen className="h-3.5 w-3.5" />;
}
