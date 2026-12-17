// Minimal local types: keeps this helper independent from @types/sql.js export shape.
export type SqlCell = string | number | Uint8Array | null;
export type SqlQueryResult = {
  columns: string[];
  values: SqlCell[][];
};
export type SqlTable = {
  columns: string[];
  rows: SqlCell[][];
};

export type SqlComparison = {
  score: number;
  exact: boolean;
  columnsMatch: boolean;
  matchedRows: number;
  expectedRows: number;
  feedback: string;
};

export function fromExecResult(results: SqlQueryResult[]): SqlTable | null {
  if (!results.length) return null;
  const first = results[0];
  return {
    columns: first.columns,
    rows: first.values,
  };
}

function cellKey(value: SqlCell): string {
  if (value === null) return "null";
  if (typeof value === "number") return `number:${Object.is(value, -0) ? 0 : value}`;
  if (typeof value === "string") return `string:${value}`;
  if (value instanceof Uint8Array) {
    const bytes = Array.from(value)
      .slice(0, 64)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return `blob:${value.length}:${bytes}`;
  }
  return `unknown:${String(value)}`;
}

function rowKey(row: SqlCell[]): string {
  return row.map(cellKey).join("\u0000");
}

function columnKey(columns: string[]): string {
  return columns.map((c) => c.trim().toLowerCase()).join("\u0000");
}

function countMatches(expected: string[], actual: string[]) {
  const counts = new Map<string, number>();
  for (const key of actual) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let matched = 0;
  for (const key of expected) {
    const left = counts.get(key) ?? 0;
    if (left > 0) {
      matched += 1;
      counts.set(key, left - 1);
    }
  }
  return matched;
}

export function compareSqlTables(actual: SqlTable | null, expected: SqlTable | null): SqlComparison {
  if (!expected) {
    return {
      score: 0,
      exact: false,
      columnsMatch: false,
      matchedRows: 0,
      expectedRows: 0,
      feedback: "Эталонный результат отсутствует. Проверьте конфигурацию задания.",
    };
  }

  if (!actual) {
    return {
      score: 0,
      exact: false,
      columnsMatch: false,
      matchedRows: 0,
      expectedRows: expected.rows.length,
      feedback: "Запрос не вернул ни одной таблицы результатов.",
    };
  }

  const columnsMatch = columnKey(actual.columns) === columnKey(expected.columns);
  const expectedRows = expected.rows.map(rowKey);
  const actualRows = actual.rows.map(rowKey);

  const orderedExact = columnsMatch && arraysEqual(expectedRows, actualRows);
  if (orderedExact) {
    return {
      score: 100,
      exact: true,
      columnsMatch,
      matchedRows: expectedRows.length,
      expectedRows: expectedRows.length,
      feedback: "Результат полностью совпадает с эталоном (включая порядок строк).",
    };
  }

  const sortedExpected = [...expectedRows].sort();
  const sortedActual = [...actualRows].sort();
  const multisetExact = columnsMatch && arraysEqual(sortedExpected, sortedActual);

  const matchedRows = countMatches(expectedRows, actualRows);
  const rowRatio = expectedRows.length === 0 ? 0 : matchedRows / expectedRows.length;

  let score = 0;
  if (columnsMatch) {
    score = Math.round(rowRatio * 50);
    if (multisetExact) score = 85;
  } else {
    // Different column names/aliases are a common mistake; cap partial score.
    score = Math.min(35, Math.round(rowRatio * 35));
  }

  const parts: string[] = [];
  if (!columnsMatch) {
    parts.push(
      `Столбцы отличаются. Ожидались: ${expected.columns.join(", ") || "(нет)"}; получено: ${
        actual.columns.join(", ") || "(нет)"
      }.`
    );
  }
  parts.push(`Совпало строк: ${matchedRows} из ${expectedRows.length}.`);
  if (multisetExact) {
    parts.push("Набор строк совпадает, но порядок строк отличается от эталона.");
  }

  return {
    score,
    exact: false,
    columnsMatch,
    matchedRows,
    expectedRows: expectedRows.length,
    feedback: parts.join(" "),
  };
}

export function resultToTableView(table: SqlTable | null) {
  if (!table) return null;
  return {
    columns: table.columns,
    rows: table.rows.map((row) => row.map(formatCell)),
  };
}

function formatCell(value: SqlCell): string {
  if (value === null) return "NULL";
  if (value instanceof Uint8Array) return `[BLOB ${value.length} bytes]`;
  return String(value);
}

function arraysEqual<T>(a: T[], b: T[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
