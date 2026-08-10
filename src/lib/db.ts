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

let browserDb: PplDatabase | null = null;

/** Dexie must only be constructed in the browser (not during Next SSR). */
export function getDb(): PplDatabase {
  if (typeof window === "undefined") {
    throw new Error("Database is only available in the browser");
  }
  if (!browserDb) {
    browserDb = new PplDatabase();
  }
  return browserDb;
}

/** Lazy proxy so importing `@/lib/db` is safe on the server. */
export const db: PplDatabase = new Proxy({} as PplDatabase, {
  get(_target, prop, receiver) {
    const value = Reflect.get(getDb(), prop, receiver);
    return typeof value === "function" ? value.bind(getDb()) : value;
  },
  set(_target, prop, value) {
    return Reflect.set(getDb(), prop, value);
  },
});
