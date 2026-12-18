import Link from "next/link";
import { BookOpen, BarChart3, FlaskConical, ArrowRight, Smartphone } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-dvh bg-gradient-to-b from-blue-50 to-white">
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold">
              BA
            </div>
            <span className="text-lg font-semibold text-slate-900">BA/SA LMS</span>
          </div>
        </header>

        <div className="flex flex-1 flex-col justify-center py-8">
          <p className="mb-3 inline-flex w-fit rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
            Платформа для одного студента · PWA · Mobile-First
          </p>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Обучение{" "}
            <span className="text-primary">бизнес-</span> и системному анализу
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            Лекции, тесты и интерактивные тренажеры (SQL, API/JSON) с автоматической проверкой
            и сохранением прогресса в локальной базе SQLite.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              Перейти к обучению
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/progress"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Мой прогресс
            </Link>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Feature
              icon={<BookOpen className="h-5 w-5 text-primary" />}
              title="Лекции"
              text="Структурированные модули по BA/SA в формате Markdown."
            />
            <Feature
              icon={<FlaskConical className="h-5 w-5 text-primary" />}
              title="Тренажеры"
              text="SQL-песочница и проверка артефактов (REST, User Story) через Zod."
            />
            <Feature
              icon={<BarChart3 className="h-5 w-5 text-primary" />}
              title="Прогресс"
              text="Результаты тестов и оценка упражнений сохраняются в SQLite."
            />
            <Feature
              icon={<Smartphone className="h-5 w-5 text-primary" />}
              title="PWA"
              text="Установка на телефон и доступ к открытым урокам офлайн."
            />
          </div>
        </div>

        <footer className="mt-10 border-t border-slate-200 pt-6 text-xs text-slate-500">
          13 модулей · 39 уроков · PWA с офлайн-доступом · прогресс в SQLite.
        </footer>
      </div>
    </main>
  );
}

function Feature({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
        {icon}
      </div>
      <h3 className="font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-600">{text}</p>
    </div>
  );
}
