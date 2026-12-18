import Link from "next/link";
import { BookOpen, ChevronRight, Clock, Layers } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getCourseProgress } from "@/lib/progress";
import { formatPercent } from "@/lib/utils";

export const metadata = {
  title: "Обучение",
};

// Progress is read from SQLite per request; without this Next prerenders the
// page at build time and keeps showing the stale 0% snapshot.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  const course = await prisma.course.findFirst({
    where: { published: true },
    orderBy: { order: "asc" },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              title: true,
              type: true,
              order: true,
              durationMin: true,
            },
          },
        },
      },
    },
  });

  if (!course || !user) {
    return (
      <div className="rounded-xl border bg-white p-6">
        <h1 className="text-xl font-semibold">Курс не найден</h1>
        <p className="mt-2 text-sm text-slate-600">
          Запустите <code className="rounded bg-slate-100 px-1">npm run db:push</code> и{" "}
          <code className="rounded bg-slate-100 px-1">npm run db:seed</code>.
        </p>
      </div>
    );
  }

  const progress = await getCourseProgress(user.id, course.id);
  const progressByModule = new Map(progress.modules.map((m) => [m.moduleId, m]));

  const totalLessons = progress.summary.totalLessons;
  const completedLessons = progress.summary.completedLessons;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">Курс</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {course.title}
        </h1>
        {course.description && (
          <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base">
            {course.description}
          </p>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <StatCard
            icon={<Layers className="h-4 w-4 text-primary" />}
            label="Модулей"
            value={String(course.modules.length)}
          />
          <StatCard
            icon={<BookOpen className="h-4 w-4 text-primary" />}
            label="Уроков"
            value={String(totalLessons)}
          />
          <StatCard
            icon={<Clock className="h-4 w-4 text-primary" />}
            label="Прогресс"
            value={`${completedLessons}/${totalLessons} (${formatPercent(progress.summary.percent)})`}
          />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
            <span>Общий прогресс курса</span>
            <span className="font-medium text-slate-900">
              {formatPercent(progress.summary.percent)}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress.summary.percent}%` }}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Программа курса</h2>
            <p className="text-sm text-slate-600">
              Модули и уроки. Нажмите на урок, чтобы открыть его.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {course.modules.map((module, index) => {
            const mp = progressByModule.get(module.id);
            const modulePercent = mp?.percent ?? 0;
            return (
              <article key={module.id} className="overflow-hidden rounded-2xl border bg-white shadow-sm">
                <div className="border-b bg-slate-50/70 px-4 py-4 sm:px-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-500">Модуль {index + 1}</p>
                      <h3 className="mt-1 text-base font-semibold text-slate-900 sm:text-lg">
                        {module.title}
                      </h3>
                      {module.description && (
                        <p className="mt-1 text-sm text-slate-600">{module.description}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-semibold text-slate-900">
                        {formatPercent(modulePercent)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {mp?.completedLessons ?? 0}/{mp?.totalLessons ?? module.lessons.length}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${modulePercent}%` }}
                    />
                  </div>
                </div>

                <ul className="divide-y">
                  {module.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <Link
                        href={`/lessons/${lesson.id}`}
                        className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 sm:px-5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-primary">
                          <LessonTypeIcon type={lesson.type} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {lesson.title}
                            </p>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                              {lessonTypeLabel(lesson.type)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {lesson.durationMin ? `${lesson.durationMin} мин` : "Урок"}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </Link>
                    </li>
                  ))}
                  {module.lessons.length === 0 && (
                    <li className="px-4 py-4 text-sm text-slate-500 sm:px-5">
                      В этом модуле пока нет уроков.
                    </li>
                  )}
                </ul>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-2 text-sm font-semibold text-slate-900">{value}</div>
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
  if (type === "test") return <span className="text-xs font-bold">T</span>;
  if (type === "exercise") return <span className="text-xs font-bold">EX</span>;
  return <BookOpen className="h-4 w-4" />;
}
