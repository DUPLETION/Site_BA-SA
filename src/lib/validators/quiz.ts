import { z } from "zod";

export const quizOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const quizQuestionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  options: z.array(quizOptionSchema).min(2),
  correctOptionIds: z.array(z.string().min(1)).min(1),
  explanation: z.string().optional(),
  multiple: z.boolean().optional(),
});

export const quizPayloadSchema = z.object({
  kind: z.literal("quiz"),
  passPercent: z.number().int().min(0).max(100).default(70),
  questions: z.array(quizQuestionSchema).min(1),
});

export type QuizPayloadInput = z.infer<typeof quizPayloadSchema>;
