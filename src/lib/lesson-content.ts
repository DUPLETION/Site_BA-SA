import { quizPayloadSchema } from "@/lib/validators/quiz";
import { exercisePayloadSchema } from "@/lib/validators/exercise";
import type { ExercisePayload, QuizPayload } from "@/types";

export function parseQuizPayload(payload: string | null): QuizPayload | null {
  if (!payload) return null;
  try {
    const json = JSON.parse(payload);
    const parsed = quizPayloadSchema.safeParse(json);
    return parsed.success ? (parsed.data as QuizPayload) : null;
  } catch {
    return null;
  }
}

export function parseExercisePayload(payload: string | null): ExercisePayload | null {
  if (!payload) return null;
  try {
    const json = JSON.parse(payload);
    const parsed = exercisePayloadSchema.safeParse(json);
    return parsed.success ? (parsed.data as ExercisePayload) : null;
  } catch {
    return null;
  }
}
