"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";

type Props = {
  lessonId: string;
  initialCompleted: boolean;
};

export function LessonCompleteButton({ lessonId, initialCompleted }: Props) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function markComplete() {
    setError(null);
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, completed: true }),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!res.ok || !data?.ok) {
      setError(data?.error || "Не удалось сохранить прогресс");
      return;
    }
    setCompleted(true);
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={markComplete}
        disabled={completed || isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
      >
        {completed ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
        {completed ? "Урок пройден" : isPending ? "Сохраняем..." : "Отметить урок как пройденный"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
