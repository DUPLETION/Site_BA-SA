import { z } from "zod";

export const sqlExercisePayloadSchema = z.object({
  kind: z.literal("sql"),
  description: z.string().min(1),
  task: z.string().min(1),
  initSql: z.string().min(1),
  solutionSql: z.string().min(1),
  passPercent: z.number().int().min(0).max(100).optional().default(70),
  starterSql: z.string().optional(),
  hints: z.array(z.string()).optional(),
});

// Artifact schemas used by the "fill the document" trainer.
export const restEndpointSchema = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  path: z
    .string()
    .min(1)
    .regex(/^\//, "Path must start with '/'")
    .regex(/^\/[a-zA-Z0-9_\-\/\{\}]*$/, "Path contains invalid characters"),
  summary: z.string().min(5, "Summary must be at least 5 characters"),
  description: z.string().optional(),
  requestBody: z
    .object({
      contentType: z.literal("application/json").default("application/json"),
      required: z.boolean().default(true),
      schema: z.record(z.any()),
      example: z.record(z.any()).optional(),
    })
    .optional(),
  responses: z
    .record(
      z.string().regex(/^[1-5][0-9]{2}$/),
      z.object({
        description: z.string().min(1),
        schema: z.record(z.any()).optional(),
        example: z.any().optional(),
      })
    )
    .refine((v) => Object.keys(v).length > 0, {
      message: "At least one response must be defined",
    }),
  authRequired: z.boolean().default(true),
  tags: z.array(z.string().min(1)).optional(),
});

export const userStorySchema = z.object({
  id: z.string().min(1),
  asA: z.string().min(2, "Role (as a) is required"),
  iWant: z.string().min(5, "Goal (I want) is required"),
  soThat: z.string().min(5, "Benefit (so that) is required"),
  acceptanceCriteria: z
    .array(
      z.object({
        given: z.string().min(1),
        when: z.string().min(1),
        then: z.string().min(1),
      })
    )
    .min(1, "At least one acceptance criterion is required"),
  priority: z.enum(["Must", "Should", "Could", "Won't"]),
  storyPoints: z.number().int().min(1).max(13).optional(),
});

export const useCaseSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(3),
  actor: z.string().min(2),
  goal: z.string().min(5),
  preconditions: z.array(z.string().min(1)).min(1),
  mainFlow: z.array(z.string().min(1)).min(2),
  alternativeFlows: z
    .array(
      z.object({
        name: z.string().min(1),
        steps: z.array(z.string().min(1)).min(1),
      })
    )
    .optional(),
  postconditions: z.array(z.string().min(1)).min(1),
});

export const artifactSchemas = {
  restEndpoint: restEndpointSchema,
  userStory: userStorySchema,
  useCase: useCaseSchema,
} as const;

export type ArtifactSchemaName = keyof typeof artifactSchemas;

export const artifactExercisePayloadSchema = z.object({
  kind: z.literal("artifact"),
  description: z.string().min(1),
  task: z.string().min(1),
  schemaName: z.enum(["restEndpoint", "userStory", "useCase"]),
  template: z.string().min(2),
  exampleSolution: z.string().optional(),
  passPercent: z.number().int().min(0).max(100).optional().default(70),
  hints: z.array(z.string()).optional(),
});

export const exercisePayloadSchema = z.discriminatedUnion("kind", [
  sqlExercisePayloadSchema,
  artifactExercisePayloadSchema,
]);

export type SqlExercisePayloadInput = z.infer<typeof sqlExercisePayloadSchema>;
export type ArtifactExercisePayloadInput = z.infer<typeof artifactExercisePayloadSchema>;
