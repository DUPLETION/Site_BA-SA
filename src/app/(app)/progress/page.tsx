import { BarChart3, BookOpen, CheckCircle2, Clock3, FlaskConical, Target } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getCourseProgress } from "@/lib/progress";
import { cn, formatPercent } from "@/lib/utils";

export const metadata = {
  title: "Мой прогресс",
};

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const user = await getCurrentUser();

  const course = await prisma.course.findFirst({
    where: { published: true },
    orderBy: { order: "asc" },
  });

  if (!user || !course) {
    return (
      <div className="rounded-xl border bg-white p-6">
        <h1 className="text-xl font-semibold">Прогресс недоступен</h1>
        <p className="mt-2 text-sm text-slate-600">Сначала создайте базу и выполните seed.</p>
      </div>
    );
  }

  const [progress, recentResults, exerciseResults] = await Promise.all([
    getCourseProgress(user.id, course.id),
    prisma.testResult.findMany({
      where: { userId: user.id },
      orderBy: { completedAt: "desc" },
      take: 5,
      include: {
        lesson: {
          select: { title: true, module: { select: { title: true } } },
        },
      },
    }),
    prisma.progress.findMany({
      where: {
        userId: user.id,
        lesson: { type: "exercise" },
        score: { not: null },
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: {
        lesson: {
          select: { title: true, module: { select: { title: true } } },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">Аналитика</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Мой прогресс</h1>
        <p className="mt-2 text-sm text-slate-600">
          Отслеживание прохождения курса, модулей, тестов и тренажеров.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <SummaryCard
            icon={<BarChart3 className="h-4 w-4 text-primary" />}
            label="Общий прогресс"
            value={formatPercent(progress.summary.percent)}
            hint={`${progress.summary.completedLessons} из ${progress.summary.totalLessons} уроков`}
          />
          <SummaryCard
            icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
            label="Пройдено уроков"
            value={String(progress.summary.completedLessons)}
            hint="С сохранением в SQLite"
          />
          <SummaryCard
            icon={<BookOpen className="h-4 w-4 text-amber-600" />}
            label="Всего уроков"
            value={String(progress.summary.totalLessons)}
            hint={course.title}
          />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
            <span>Прогресс по курсу</span>
            <span className="font-medium text-slate-900">{formatPercent(progress.summary.percent)}</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress.summary.percent}%` }}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Прогресс по модулям</h2>
          <p className="text-sm text-slate-600">Сколько уроков завершено в каждом модуле.</p>
        </div>
        <div className="space-y-4">
          {progress.modules.map((m) => (
            <div key={m.moduleId} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{m.moduleTitle}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {m.completedLessons} из {m.totalLessons} уроков завершено
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-slate-900">
                  {formatPercent(m.percent)}
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-primary" style={{ width: `${m.percent}%` }} />
              </div>
            </div>
          ))}
          {progress.modules.length === 0 && (
            <p className="text-sm text-slate-500">Модули пока не найдены.</p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Последние результаты тестов</h2>
          <p className="text-sm text-slate-600">Последние 5 попыток по тестам.</p>
        </div>

        {recentResults.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
            Пока нет результатов тестов. После прохождения тестов они появятся здесь.
          </div>
        ) : (
          <div className="space-y-3">
            {recentResults.map((r) => (
              <div
                key={r.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{r.lesson.title}</p>
                  <p className="truncate text-xs text-slate-500">{r.lesson.module.title}</p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="font-semibold text-slate-900">{r.percentage}%</span>
                  <span>
                    {r.correctAnswers}/{r.totalQuestions} верно
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3.5 w-3.5" />
                    {new Date(r.completedAt).toLocaleString("ru-RU")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Последние результаты тренажеров</h2>
          <p className="text-sm text-slate-600">SQL-песочница и проверка артефактов.</p>
        </div>

        {exerciseResults.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
            Пока нет результатов тренажеров. Откройте урок-тренажер и нажмите «Проверить и сохранить».
          </div>
        ) : (
          <div className="space-y-3">
            {exerciseResults.map((p) => {
              const meta = parseExerciseDetails(p.details);
              const passed = p.completed;
              return (
                <div
                  key={p.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">{p.lesson.title}</p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                        <FlaskConical className="h-3 w-3" />
                        {exerciseKindLabel(meta?.kind)}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500">{p.lesson.module.title}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 font-semibold",
                        passed ? "text-emerald-700" : "text-amber-700"
                      )}
                    >
                      {passed && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {typeof p.score === "number" ? formatPercent(p.score) : "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Target className="h-3.5 w-3.5" />
                      {passed ? "Зачтено" : "Не пройдено"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" />
                      {new Date(p.updatedAt).toLocaleString("ru-RU")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function parseExerciseDetails(details: string | null): { kind?: string } | null {
  if (!details) return null;
  try {
    const value: unknown = JSON.parse(details);
    if (!value || typeof value !== "object") return null;
    const kind = (value as { kind?: unknown }).kind;
    return typeof kind === "string" ? { kind } : {};
  } catch {
    return null;
  }
}

function exerciseKindLabel(kind?: string) {
  switch (kind) {
    case "sql":
      return "SQL";
    case "artifact":
      return "Артефакт";
    default:
      return "Тренажер";
  }
}

function SummaryCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{hint}</div>
    </div>
  );
}
