import Dexie, { type EntityTable } from "dexie";
import type {
  Exercise,
  SessionExercise,
  SetLog,
  TemplateExercise,
  WorkoutSession,
  WorkoutTemplate,
} from "./types";

export class PplDatabase extends Dexie {
  exercises!: EntityTable<Exercise, "id">;
  templates!: EntityTable<WorkoutTemplate, "id">;
  templateExercises!: EntityTable<TemplateExercise, "id">;
  sessions!: EntityTable<WorkoutSession, "id">;
  sessionExercises!: EntityTable<SessionExercise, "id">;
  sets!: EntityTable<SetLog, "id">;

  constructor() {
    // v4: exercise video URLs + clean program seed.
    super("ppl-tracker-v4");
    this.version(1).stores({
      exercises: "id, dayType, name, primaryMuscle",
      templates: "id, dayType, weekday, sortOrder, name",
      templateExercises: "id, templateId, exerciseId, order",
      sessions: "id, dayType, startedAt, completedAt",
      sessionExercises: "id, sessionId, exerciseId, order",
      sets: "id, sessionExerciseId, setNumber",
    });
  }
}

export const db = new PplDatabase();
