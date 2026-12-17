"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Clock3,
  Code2,
  FileJson2,
  Lightbulb,
  RotateCcw,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { ArtifactExercisePayload } from "@/types";
import type { ArtifactIssue } from "@/lib/artifact-check";
import { parseFailure, validateArtifact } from "@/lib/artifact-check";
import { parseArtifactText, stringifyArtifact, type ArtifactFormat } from "@/lib/artifact-parse";
import { cn } from "@/lib/utils";

type Props = {
  lessonId: string;
  exercise: ArtifactExercisePayload;
  initialScore?: number | null;
  initialCompleted?: boolean;
};

type CheckResult = {
  valid: boolean;
  score: number;
  issues: ArtifactIssue[];
  message: string;
  source: "local" | "saved";
};

type SubmitResponse = {
  ok: true;
  score: number;
  passed: boolean;
  passPercent: number;
  valid: boolean;
  issues: ArtifactIssue[];
  message: string;
};

const schemaLabels: Record<ArtifactExercisePayload["schemaName"], string> = {
  restEndpoint: "REST API endpoint",
  userStory: "User Story",
  useCase: "Use Case",
};

export function ArtifactTrainer({ lessonId, exercise, initialScore, initialCompleted }: Props) {
  const router = useRouter();
  const passPercent = exercise.passPercent ?? 70;

  const [format, setFormat] = useState<ArtifactFormat>("json");
  const [text, setText] = useState(() => templateForFormat(exercise.template, "json"));
  const [result, setResult] = useState<CheckResult | null>(null);
  const [score, setScore] = useState<number | null>(initialScore ?? null);
  const [passed, setPassed] = useState(Boolean(initialCompleted));
  const [busy, setBusy] = useState<"check" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    startedAtRef.current = Date.now();
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const parsedForPreview = useMemo(() => parseArtifactText(text, format), [text, format]);
  const exampleText = useMemo(() => {
    if (!exercise.exampleSolution) return null;
    return templateForFormat(exercise.exampleSolution, format);
  }, [exercise.exampleSolution, format]);

  const topLevelFields = useMemo(() => {
    if (!parsedForPreview.ok) return [];
    const value = parsedForPreview.value;
    if (!value || typeof value !== "object" || Array.isArray(value)) return [];
    return Object.keys(value);
  }, [parsedForPreview]);

  const invalidPaths = useMemo(() => {
    return Array.from(new Set(result?.issues.map((issue) => issue.path) ?? []));
  }, [result]);

  function changeFormat(next: ArtifactFormat) {
    if (next === format) return;
    const current = parseArtifactText(text, format);
    const value = current.ok ? current.value : parseTemplate(exercise.template);
    setText(stringifyArtifact(value, next));
    setFormat(next);
    setResult(null);
    setError(null);
  }

  function reset() {
    setText(templateForFormat(exercise.template, format));
    setResult(null);
    setError(null);
    setScore(null);
    setPassed(false);
    startedAtRef.current = Date.now();
    setElapsedSec(0);
  }

  async function check(save: boolean) {
    setBusy(save ? "save" : "check");
    setError(null);

    const parsed = parseArtifactText(text, format);
    const local: CheckResult = parsed.ok
      ? { ...validateArtifact(exercise.schemaName, parsed.value), source: "local" }
      : { ...parseFailure(parsed.issue.message), source: "local" };
    setResult(local);

    if (!save) {
      setBusy(null);
      return;
    }

    try {
      const durationSec = Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000));
      const res = await fetch("/api/exercises/artifact/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, format, text, durationSec }),
      });
      const data = (await res.json().catch(() => null)) as SubmitResponse | { error?: string } | null;

      if (!res.ok || !data || !("ok" in data) || !data.ok) {
        setError((data as { error?: string } | null)?.error || "Не удалось сохранить результат.");
        return;
      }

      setScore(data.score);
      setPassed(data.passed);
      setResult({
        valid: data.valid,
        score: data.score,
        issues: data.issues,
        message: data.message,
        source: "saved",
      });
      router.refresh();
    } catch {
      setError("Ошибка сети при сохранении результата. Попробуйте еще раз.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-slate-50 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <FileJson2 className="h-4 w-4 text-primary" />
              Тренажер документа
            </p>
            <p className="mt-1 text-xs font-medium text-primary">
              Схема: {schemaLabels[exercise.schemaName]}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{exercise.description}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-slate-900">
              {exercise.task}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {score !== null && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                  passed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                )}
              >
                {passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                Оценка: {score}%
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs text-slate-600">
              <Clock3 className="h-3.5 w-3.5" />
              {formatDuration(elapsedSec)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-white">
            {(["json", "yaml"] as ArtifactFormat[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => changeFormat(item)}
                className={cn(
                  "px-3 py-1.5 font-medium transition",
                  format === item
                    ? "bg-primary text-primary-foreground"
                    : "text-slate-600 hover:bg-slate-50"
                )}
              >
                {item.toUpperCase()}
              </button>
            ))}
          </div>

          {exercise.hints && exercise.hints.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHints((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-medium text-amber-800 hover:bg-amber-100"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              Подсказки ({exercise.hints.length})
            </button>
          )}

          {exampleText && (
            <button
              type="button"
              onClick={() => setShowExample((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              <ChevronDown className={cn("h-3.5 w-3.5 transition", showExample && "rotate-180")} />
              Пример решения
            </button>
          )}

          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-slate-500">
            Порог: {passPercent}%
          </span>
        </div>

        {showHints && exercise.hints && exercise.hints.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-900">
            {exercise.hints.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        )}

        {showExample && exampleText && (
          <div className="mt-3">
            <p className="mb-1 text-xs font-medium text-slate-600">Эталонный артефакт:</p>
            <pre className="max-w-full overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">
              {exampleText}
            </pre>
          </div>
        )}
      </div>

      <div className="rounded-xl border bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="artifact-editor" className="text-sm font-semibold text-slate-900">
            Редактор артефакта
          </label>
          <span className="text-xs text-slate-500">{format.toUpperCase()}</span>
        </div>
        <textarea
          id="artifact-editor"
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          rows={14}
          aria-label={`Артефакт в формате ${format.toUpperCase()}`}
          className="mt-2 block max-w-full w-full resize-y overflow-x-auto rounded-lg border border-slate-300 bg-slate-950 p-3 font-mono text-xs leading-6 text-slate-100 outline-none ring-primary/20 transition focus:border-primary focus:ring-4 sm:text-sm"
        />

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => check(false)}
            disabled={busy !== null}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Code2 className="h-4 w-4" />
            {busy === "check" ? "Проверяем..." : "Проверить локально"}
          </button>
          <button
            type="button"
            onClick={() => check(true)}
            disabled={busy !== null}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {busy === "save" ? "Проверяем и сохраняем..." : "Проверить и сохранить"}
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={busy !== null}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" />
            Сбросить
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Локальная проверка показывает ошибки сразу. Кнопка «Проверить и сохранить» повторно
          проверяет документ на сервере и записывает результат в SQLite.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div
          className={cn(
            "rounded-xl border p-4",
            result.valid ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"
          )}
        >
          <div className="flex items-start gap-3">
            {result.valid ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
            )}
            <div className="min-w-0">
              <p
                className={cn(
                  "text-sm font-semibold",
                  result.valid ? "text-emerald-900" : "text-red-900"
                )}
              >
                {result.valid ? "Артефакт валиден" : "Найдены ошибки валидации"}
                <span className="ml-2 font-medium">
                  {result.score}% · {result.source === "saved" ? "сохранено" : "локальная проверка"}
                </span>
              </p>
              <p className={cn("mt-1 text-sm", result.valid ? "text-emerald-800" : "text-red-800")}>
                {result.message}
              </p>
            </div>
          </div>

          {topLevelFields.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-slate-600">Проверенные поля:</p>
              <div className="flex flex-wrap gap-2">
                {topLevelFields.map((field) => {
                  const invalid = invalidPaths.some(
                    (path) => path === field || path.startsWith(`${field}.`)
                  );
                  return (
                    <span
                      key={field}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs",
                        invalid
                          ? "border-red-300 bg-red-100 text-red-800"
                          : "border-emerald-300 bg-emerald-100 text-emerald-800"
                      )}
                    >
                      {invalid ? <XCircle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                      {field}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {result.issues.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-slate-600">Список ошибок:</p>
              {result.issues.map((issue, index) => (
                <div
                  key={`${issue.path}-${index}`}
                  className="rounded-lg border border-red-200 bg-white/80 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                      {issue.path}
                    </code>
                    <span className="text-xs text-slate-500">{issue.code}</span>
                  </div>
                  <p className="mt-1 text-slate-800">{humanizeIssue(issue)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!result && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <p className="inline-flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4" />
            Как проверяется артефакт
          </p>
          <p className="mt-1 text-blue-800">
            Документ разбирается как {format.toUpperCase()} и проверяется Zod-схемой. Каждая ошибка
            стоит 10 баллов; при оценке ниже {passPercent}% урок не считается пройденным.
          </p>
        </div>
      )}
    </div>
  );
}

function templateForFormat(template: string, format: ArtifactFormat) {
  return stringifyArtifact(parseTemplate(template), format);
}

function parseTemplate(template: string) {
  const parsed = parseArtifactText(template, "json");
  return parsed.ok ? parsed.value : {};
}

function humanizeIssue(issue: ArtifactIssue) {
  switch (issue.message) {
    case "Required":
      return "Обязательное поле отсутствует.";
    case "Invalid enum value":
      return "Недопустимое значение. Проверьте список разрешенных вариантов.";
    default:
      return issue.message;
  }
}

function formatDuration(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
