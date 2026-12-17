export type LessonKind = "lecture" | "test" | "exercise";

export type QuizOption = {
  id: string;
  text: string;
};

export type QuizQuestion = {
  id: string;
  text: string;
  options: QuizOption[];
  // One or more correct option ids.
  correctOptionIds: string[];
  explanation?: string;
  multiple?: boolean;
};

export type QuizPayload = {
  kind: "quiz";
  passPercent: number; // e.g. 70
  questions: QuizQuestion[];
};

export type SqlExercisePayload = {
  kind: "sql";
  description: string;
  task: string;
  // SQL used to initialize the in-browser DB (CREATE TABLE + INSERT ...).
  initSql: string;
  // Reference solution; its result is compared to the user's result.
  solutionSql: string;
  // Score threshold for treating the exercise as completed.
  passPercent?: number;
  // Optional starter query shown in the editor.
  starterSql?: string;
  // Optional hints shown in UI.
  hints?: string[];
};

export type ArtifactFieldSchema = {
  name: string;
  label: string;
  type: "string" | "number" | "boolean" | "enum" | "json";
  required?: boolean;
  description?: string;
  options?: string[]; // for enum
};

export type ArtifactExercisePayload = {
  kind: "artifact";
  description: string;
  task: string;
  // "json" editor content expected; validated with a Zod schema described by schemaName.
  schemaName: "restEndpoint" | "userStory" | "useCase";
  // Starter template shown in editor.
  template: string;
  // Optional reference/ideal answer for display after check.
  exampleSolution?: string;
  // Score threshold for treating the exercise as completed (default 70).
  passPercent?: number;
  hints?: string[];
};

export type ExercisePayload = SqlExercisePayload | ArtifactExercisePayload;
export type LessonPayload = QuizPayload | ExercisePayload;

export type ProgressSummary = {
  totalLessons: number;
  completedLessons: number;
  percent: number;
};

export type ModuleProgress = {
  moduleId: string;
  moduleTitle: string;
  totalLessons: number;
  completedLessons: number;
  percent: number;
};
