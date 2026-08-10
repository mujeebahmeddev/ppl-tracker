import Dexie, { type EntityTable } from "dexie";
import type {
  BodyMeasurement,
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
  measurements!: EntityTable<BodyMeasurement, "id">;

  constructor() {
    // v5: calendar dateKeys + body measurements.
    super("ppl-tracker-v5");
    this.version(1).stores({
      exercises: "id, dayType, name, primaryMuscle",
      templates: "id, dayType, weekday, sortOrder, name",
      templateExercises: "id, templateId, exerciseId, order",
      sessions: "id, dayType, dateKey, startedAt, completedAt",
      sessionExercises: "id, sessionId, exerciseId, order",
      sets: "id, sessionExerciseId, setNumber",
      measurements: "id, dateKey, createdAt",
    });
  }
}

export const db = new PplDatabase();
