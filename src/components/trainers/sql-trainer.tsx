"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Clock3,
  Database,
  Lightbulb,
  Play,
  RotateCcw,
  Send,
  Table2,
  XCircle,
} from "lucide-react";
import type { SqlExercisePayload } from "@/types";
import {
  compareSqlTables,
  fromExecResult,
  resultToTableView,
  type SqlTable,
} from "@/lib/sql-check";
import { clamp, cn } from "@/lib/utils";

type Props = {
  lessonId: string;
  exercise: SqlExercisePayload;
  initialScore?: number | null;
  initialCompleted?: boolean;
};

type SavedTableView = {
  columns: string[];
  rows: string[][];
};

type SqlJsDatabase = {
  run: (sql: string) => void;
  exec: (sql: string) => Array<{ columns: string[]; values: Array<Array<string | number | Uint8Array | null>> }>;
  close: () => void;
};

type SqlJsEngine = {
  Database: new () => SqlJsDatabase;
};

export function SqlTrainer({ lessonId, exercise, initialScore, initialCompleted }: Props) {
  const router = useRouter();
  const [sql, setSql] = useState(exercise.starterSql ?? "-- Напишите SQL-запрос\nSELECT ");
  const [table, setTable] = useState<SqlTable | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(initialScore ?? null);
  const [passed, setPassed] = useState(Boolean(initialCompleted));
  const [busy, setBusy] = useState<"run" | "check" | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [showSchema, setShowSchema] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const startedAtRef = useRef<number>(Date.now());

  const passPercent = exercise.passPercent ?? 70;

  useEffect(() => {
    startedAtRef.current = Date.now();
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  async function getEngine(): Promise<SqlJsEngine> {
    const { default: initSqlJs } = await import("sql.js");
    const engine = await initSqlJs({ locateFile: () => "/sql-wasm.wasm" });
    return engine as unknown as SqlJsEngine;
  }

  function createDb(SQL: SqlJsEngine): SqlJsDatabase {
    const db = new SQL.Database();
    db.run(exercise.initSql);
    return db;
  }

  async function runQuery(mode: "run" | "check") {
    setBusy(mode);
    setError(null);
    setFeedback(null);

    let userDb: SqlJsDatabase | null = null;
    let solutionDb: SqlJsDatabase | null = null;

    try {
      const SQL = await getEngine();
      userDb = createDb(SQL);
      const result = userDb.exec(sql);
      const actual = fromExecResult(result);
      setTable(actual);

      if (!actual) {
        setFeedback("Запрос выполнен, но не вернул строк. Попробуйте SELECT-запрос.");
      }

      if (mode === "check") {
        if (!sql.trim()) {
          setError("Введите SQL-запрос.");
          return;
        }

        solutionDb = createDb(SQL);
        const expectedResult = solutionDb.exec(exercise.solutionSql);
        const expected = fromExecResult(expectedResult);
        const comparison = compareSqlTables(actual, expected);

        setScore(comparison.score);
        setPassed(comparison.score >= passPercent);
        setFeedback(comparison.feedback);

        const durationSec = Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000));
        await saveResult({
          score: comparison.score,
          exact: comparison.exact,
          feedback: comparison.feedback,
          actual: resultToTableView(actual),
          durationSec,
        });
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setError(`Ошибка выполнения SQL: ${message}`);
      if (mode === "check") {
        setScore(0);
        setPassed(false);
        setFeedback("Запрос не удалось выполнить. Исправьте синтаксис и попробуйте снова.");
      }
    } finally {
      userDb?.close();
      solutionDb?.close();
      setBusy(null);
    }
  }

  async function saveResult(payload: {
    score: number;
    exact: boolean;
    feedback: string;
    actual: SavedTableView | null;
    durationSec: number;
  }) {
    try {
      const res = await fetch("/api/exercises/sql/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          sql,
          score: clamp(payload.score, 0, 100),
          exact: payload.exact,
          feedback: payload.feedback,
          durationSec: payload.durationSec,
          actualColumns: payload.actual?.columns ?? [],
          actualRows: payload.actual?.rows ?? [],
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!res.ok || !data?.ok) {
        setError((data as { error?: string } | null)?.error || "Не удалось сохранить результат.");
        return;
      }
      router.refresh();
    } catch {
      setError("Ошибка сети при сохранении результата. Попробуйте еще раз.");
    }
  }

  function reset() {
    setSql(exercise.starterSql ?? "-- Напишите SQL-запрос\nSELECT ");
    setTable(null);
    setError(null);
    setFeedback(null);
    setScore(null);
    setPassed(false);
    startedAtRef.current = Date.now();
    setElapsedSec(0);
  }

  const view = resultToTableView(table);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-slate-50 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Database className="h-4 w-4 text-primary" />
              SQL-песочница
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
          <button
            type="button"
            onClick={() => setShowSchema((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            <ChevronDown className={cn("h-3.5 w-3.5 transition", showSchema && "rotate-180")} />
            Схема и данные
          </button>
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
          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-slate-500">
            Порог: {passPercent}%
          </span>
        </div>

        {showSchema && (
          <div className="mt-3">
            <p className="mb-1 text-xs font-medium text-slate-600">SQL инициализации базы:</p>
            <pre className="max-w-full overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-slate-100">
              {exercise.initSql}
            </pre>
          </div>
        )}

        {showHints && exercise.hints && exercise.hints.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-900">
            {exercise.hints.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border bg-white p-4">
        <label htmlFor="sql-editor" className="text-sm font-semibold text-slate-900">
          Редактор SQL
        </label>
        <textarea
          id="sql-editor"
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          rows={10}
          aria-label="SQL-запрос"
          className="mt-2 block max-w-full w-full resize-y overflow-x-auto rounded-lg border border-slate-300 bg-slate-950 p-3 font-mono text-xs leading-6 text-slate-100 outline-none ring-primary/20 transition focus:border-primary focus:ring-4 sm:text-sm"
        />

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => runQuery("run")}
            disabled={busy !== null}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Play className="h-4 w-4" />
            {busy === "run" ? "Выполняем..." : "Запустить запрос"}
          </button>
          <button
            type="button"
            onClick={() => runQuery("check")}
            disabled={busy !== null}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {busy === "check" ? "Проверяем..." : "Проверить и сохранить"}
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
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {feedback && (
        <div
          className={cn(
            "rounded-lg border px-3 py-2 text-sm",
            score !== null && score >= passPercent
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-blue-200 bg-blue-50 text-blue-800"
          )}
        >
          <span className="font-medium">Обратная связь: </span>
          {feedback}
        </div>
      )}

      <div className="rounded-xl border bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Table2 className="h-4 w-4 text-primary" />
            Результат запроса
          </h3>
          {view && (
            <span className="text-xs text-slate-500">
              {view.rows.length} строк · {view.columns.length} столбцов
            </span>
          )}
        </div>

        {!view ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Запустите запрос, чтобы увидеть результат.
          </div>
        ) : view.rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Запрос выполнен, но вернул 0 строк.
          </div>
        ) : (
          <div className="max-w-full overflow-x-auto rounded-lg border">
            <table className="w-full min-w-max border-collapse text-left text-xs sm:text-sm">
              <thead className="bg-slate-100">
                <tr>
                  {view.columns.map((column, i) => (
                    <th key={`${column}-${i}`} className="whitespace-nowrap border-b px-3 py-2 font-semibold text-slate-800">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className={rowIndex % 2 ? "bg-slate-50/60" : undefined}>
                    {row.map((cell, cellIndex) => (
                      <td
                        key={cellIndex}
                        className="max-w-[16rem] truncate border-b px-3 py-2 text-slate-700"
                        title={cell}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function formatDuration(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
