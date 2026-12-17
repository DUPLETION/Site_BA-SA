import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import type { ArtifactIssue } from "@/lib/artifact-check";

export type ArtifactFormat = "json" | "yaml";

type ParseResult =
  | { ok: true; value: unknown }
  | { ok: false; issue: ArtifactIssue };

export function parseArtifactText(text: string, format: ArtifactFormat): ParseResult {
  if (!text.trim()) {
    return {
      ok: false,
      issue: {
        path: "format",
        message: "Документ пуст. Заполните шаблон или вставьте артефакт.",
        code: "parse",
      },
    };
  }

  try {
    const value = format === "json" ? JSON.parse(text) : parseYaml(text);
    return { ok: true, value };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      issue: {
        path: "format",
        message: `Ошибка разбора ${format.toUpperCase()}: ${message}`,
        code: "parse",
      },
    };
  }
}

export function stringifyArtifact(value: unknown, format: ArtifactFormat): string {
  if (format === "json") {
    return JSON.stringify(value ?? {}, null, 2);
  }
  return stringifyYaml(value ?? {});
}
