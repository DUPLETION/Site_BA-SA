"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, RotateCcw, Send, Clock3 } from "lucide-react";
import type { QuizPayload } from "@/types";
import { cn } from "@/lib/utils";

type Props = {
  lessonId: string;
  quiz: QuizPayload;
  initialCompleted?: boolean;
  initialScore?: number | null;
};

type SubmitResult = {
  ok: boolean;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  passed: boolean;
  passPercent: number;
  questionResults: Record<
    string,
    {
      correct: boolean;
      selectedOptionIds: string[];
      correctOptionIds: string[];
      explanation?: string;
    }
  >;
};

export function QuizRunner({ lessonId, quiz, initialCompleted, initialScore }: Props) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (result) return;
    startedAtRef.current = Date.now();
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [result]);

  const total = quiz.questions.length;
  const answeredCount = useMemo(
    () => quiz.questions.filter((q) => (answers[q.id]?.length ?? 0) > 0).length,
    [answers, quiz.questions]
  );

  function toggleOption(questionId: string, optionId: string, multiple: boolean) {
    if (result) return; // lock after submit; allow reset
    setAnswers((prev) => {
      const current = prev[questionId] ?? [];
      if (!multiple) {
        return { ...prev, [questionId]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [questionId]: current.filter((id) => id !== optionId) };
      }
      return { ...prev, [questionId]: [...current, optionId] };
    });
  }

  async function onSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      const durationSec = Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000));
      const res = await fetch("/api/tests/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, answers, durationSec }),
      });
      const data = (await res.json().catch(() => null)) as SubmitResult | { error?: string } | null;
      if (!res.ok || !data || !("ok" in data) || !data.ok) {
        setError((data as { error?: string } | null)?.error || "Не удалось отправить тест");
        return;
      }
      setResult(data as SubmitResult);
      router.refresh();
    } catch {
      setError("Ошибка сети. Попробуйте еще раз.");
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setAnswers({});
    setResult(null);
    setError(null);
    setElapsedSec(0);
    startedAtRef.current = Date.now();
  }

  const score = result?.score ?? initialScore ?? null;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-slate-50 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-900">Проверка знаний</p>
            <p className="mt-1 text-xs text-slate-600">
              Вопросов: {total} · Отвечено: {answeredCount}/{total} · Порог прохождения: {quiz.passPercent}%
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock3 className="h-3.5 w-3.5" />
              Время: {formatDuration(elapsedSec)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {score !== null && score !== undefined && (
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
                  (result?.passed ?? (initialCompleted && score >= quiz.passPercent))
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
                )}
              >
                Результат: {score}%
              </span>
            )}
          </div>
        </div>

        {result && (
          <div
            className={cn(
              "mt-3 rounded-lg border px-3 py-2 text-sm",
              result.passed
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            )}
          >
            {result.passed ? "Тест пройден." : "Тест не пройден."} Правильных ответов:{" "}
            <span className="font-semibold">
              {result.correctAnswers}/{result.totalQuestions}
            </span>{" "}
            ({result.score}%).
          </div>
        )}
      </div>

      <div className="space-y-4">
        {quiz.questions.map((q, index) => {
          const qResult = result?.questionResults[q.id];
          const selected = new Set(answers[q.id] ?? []);
          return (
            <div key={q.id} className="rounded-xl border bg-white p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">
                    Вопрос {index + 1} из {total}
                    {q.multiple ? " · несколько вариантов" : ""}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 sm:text-base">
                    {q.text}
                  </h3>
                </div>
                {qResult && (
                  <div className="shrink-0">
                    {qResult.correct ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Верно
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-1 text-xs font-medium text-red-700">
                        <XCircle className="h-3.5 w-3.5" /> Неверно
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-2">
                {q.options.map((option) => {
                  const isSelected = selected.has(option.id);
                  const isCorrect = qResult?.correctOptionIds.includes(option.id) ?? false;
                  const showAsCorrect = !!qResult && isCorrect;
                  const showAsWrongSelected = !!qResult && isSelected && !isCorrect;

                  return (
                    <label
                      key={option.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 text-sm transition",
                        !qResult && "hover:bg-slate-50",
                        !qResult && isSelected && "border-primary/40 bg-blue-50/50",
                        showAsCorrect && "border-emerald-300 bg-emerald-50",
                        showAsWrongSelected && "border-red-300 bg-red-50",
                        result && "cursor-default"
                      )}
                    >
                      <input
                        type={q.multiple ? "checkbox" : "radio"}
                        name={`q-${q.id}`}
                        checked={isSelected}
                        onChange={() => toggleOption(q.id, option.id, !!q.multiple)}
                        disabled={!!result}
                        className="mt-0.5 h-4 w-4 shrink-0 border-slate-300 text-primary focus:ring-primary"
                      />
                      <span className="min-w-0 text-slate-700">
                        {option.text}
                        {showAsCorrect && (
                          <span className="ml-2 text-xs font-medium text-emerald-700">(правильный ответ)</span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>

              {qResult?.explanation && (
                <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  <span className="font-medium text-slate-900">Пояснение: </span>
                  {qResult.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          После отправки вы увидите правильные ответы и пояснения. Результат сохранится в прогрессе.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          {result && (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Пройти еще раз
            </button>
          )}
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting || answeredCount === 0 || !!result}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Проверяем..." : "Отправить тест"}
          </button>
        </div>
      </div>
    </div>
  );
}

function formatDuration(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
