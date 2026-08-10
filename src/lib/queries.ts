import { db } from "./db";
import { toDateKey } from "./dates";
import { createId } from "./id";
import { queueCloudSync } from "./sync";
import type {
  BodyMeasurement,
  DayType,
  Exercise,
  MeasurementInput,
  SessionExercise,
  SetLog,
  SetStyle,
  WorkoutSession,
  WorkoutTemplate,
} from "./types";

export type ExerciseInput = {
  name: string;
  dayType: Exclude<DayType, "rest">;
  primaryMuscle: string;
  equipment: string;
  notes: string;
  videoUrl: string;
};

export type PlanItem = {
  exerciseId: string;
  targetSets: number;
  targetReps: string;
  setStyle: SetStyle;
  isWarmup: boolean;
  supersetGroup: string | null;
  notes: string;
};

export async function addExercise(input: ExerciseInput): Promise<string> {
  const id = createId();
  await db.exercises.add({
    id,
    ...input,
    createdAt: Date.now(),
  });
  queueCloudSync();
  return id;
}

export async function updateExercise(
  id: string,
  input: ExerciseInput,
): Promise<void> {
  await db.exercises.update(id, input);
  queueCloudSync();
}

export async function deleteExercise(id: string): Promise<void> {
  await db.transaction(
    "rw",
    db.exercises,
    db.templateExercises,
    async () => {
      await db.exercises.delete(id);
      await db.templateExercises.where("exerciseId").equals(id).delete();
    },
  );
  queueCloudSync();
}

export async function getActiveSession(): Promise<WorkoutSession | undefined> {
  return db.sessions.filter((s) => s.completedAt == null).first();
}

function emptySet(
  sessionExerciseId: string,
  setNumber: number,
): Omit<SetLog, "id"> {
  return {
    sessionExerciseId,
    setNumber,
    reps: 0,
    weight: 0,
    durationSec: 0,
    completed: false,
  };
}

export async function startSession(
  dayType: DayType,
  templateId?: string,
  dateKey?: string,
): Promise<string> {
  if (dayType === "rest") {
    throw new Error("Cannot start a rest day session");
  }

  const sessionId = createId();
  const sessionDateKey = dateKey ?? toDateKey();
  let exercisePlan: PlanItem[] = [];
  let resolvedTemplateId = templateId;

  if (templateId) {
    const items = await db.templateExercises
      .where("templateId")
      .equals(templateId)
      .sortBy("order");
    exercisePlan = items.map((i) => ({
      exerciseId: i.exerciseId,
      targetSets: i.targetSets,
      targetReps: i.targetReps,
      setStyle: i.setStyle,
      isWarmup: i.isWarmup,
      supersetGroup: i.supersetGroup,
      notes: i.notes,
    }));
  } else {
    const dayTemplates = await db.templates
      .where("dayType")
      .equals(dayType)
      .sortBy("sortOrder");
    const template = dayTemplates[0];
    if (template) {
      resolvedTemplateId = template.id;
      const items = await db.templateExercises
        .where("templateId")
        .equals(template.id)
        .sortBy("order");
      exercisePlan = items.map((i) => ({
        exerciseId: i.exerciseId,
        targetSets: i.targetSets,
        targetReps: i.targetReps,
        setStyle: i.setStyle,
        isWarmup: i.isWarmup,
        supersetGroup: i.supersetGroup,
        notes: i.notes,
      }));
    }
  }

  await db.transaction(
    "rw",
    db.sessions,
    db.sessionExercises,
    db.sets,
    async () => {
      await db.sessions.add({
        id: sessionId,
        dayType,
        templateId: resolvedTemplateId,
        startedAt: Date.now(),
        dateKey: sessionDateKey,
      });

      for (const [index, item] of exercisePlan.entries()) {
        const seId = createId();
        await db.sessionExercises.add({
          id: seId,
          sessionId,
          exerciseId: item.exerciseId,
          order: index,
          targetSets: item.targetSets,
          targetReps: item.targetReps,
          setStyle: item.setStyle,
          isWarmup: item.isWarmup,
          supersetGroup: item.supersetGroup,
          notes: item.notes,
        });
        for (let s = 1; s <= item.targetSets; s++) {
          await db.sets.add({
            id: createId(),
            ...emptySet(seId, s),
          });
        }
      }
    },
  );

  queueCloudSync();
  return sessionId;
}

export async function addExerciseToSession(
  sessionId: string,
  exerciseId: string,
  targetSets = 3,
  options?: Partial<
    Pick<
      SessionExercise,
      | "targetReps"
      | "setStyle"
      | "isWarmup"
      | "supersetGroup"
      | "notes"
    >
  >,
): Promise<void> {
  const existing = await db.sessionExercises
    .where("sessionId")
    .equals(sessionId)
    .toArray();
  const order = existing.length;
  const seId = createId();
  await db.transaction("rw", db.sessionExercises, db.sets, async () => {
    await db.sessionExercises.add({
      id: seId,
      sessionId,
      exerciseId,
      order,
      targetSets,
      targetReps: options?.targetReps ?? "8-12",
      setStyle: options?.setStyle ?? "reps",
      isWarmup: options?.isWarmup ?? false,
      supersetGroup: options?.supersetGroup ?? null,
      notes: options?.notes ?? "",
    });
    for (let s = 1; s <= targetSets; s++) {
      await db.sets.add({
        id: createId(),
        ...emptySet(seId, s),
      });
    }
  });
  queueCloudSync();
}

export async function updateSet(
  setId: string,
  patch: Partial<
    Pick<SetLog, "reps" | "weight" | "durationSec" | "completed">
  >,
): Promise<void> {
  await db.sets.update(setId, patch);
  queueCloudSync();
}

export async function addSetToSessionExercise(
  sessionExerciseId: string,
): Promise<void> {
  const sets = await db.sets
    .where("sessionExerciseId")
    .equals(sessionExerciseId)
    .toArray();
  const setNumber = sets.length + 1;
  await db.sets.add({
    id: createId(),
    ...emptySet(sessionExerciseId, setNumber),
  });
  queueCloudSync();
}

/** Delete one set and renumber remaining sets for that exercise. */
export async function removeSetFromSessionExercise(
  setId: string,
): Promise<void> {
  const target = await db.sets.get(setId);
  if (!target) return;

  await db.transaction("rw", db.sets, async () => {
    await db.sets.delete(setId);
    const remaining = await db.sets
      .where("sessionExerciseId")
      .equals(target.sessionExerciseId)
      .sortBy("setNumber");
    for (const [index, set] of remaining.entries()) {
      const nextNumber = index + 1;
      if (set.setNumber !== nextNumber) {
        await db.sets.update(set.id, { setNumber: nextNumber });
      }
    }
  });
  queueCloudSync();
}

/** Remove one exercise (and its sets) from a live or past session. */
export async function removeExerciseFromSession(
  sessionExerciseId: string,
): Promise<void> {
  await db.transaction("rw", db.sessionExercises, db.sets, async () => {
    await db.sets.where("sessionExerciseId").equals(sessionExerciseId).delete();
    await db.sessionExercises.delete(sessionExerciseId);
  });
  queueCloudSync();
}

export type SessionFinishInput = {
  bodyWeightKg?: number;
  perceivedEffort?: number;
  sessionNotes?: string;
};

export async function completeSession(
  sessionId: string,
  extras?: SessionFinishInput,
): Promise<void> {
  await db.sessions.update(sessionId, {
    completedAt: Date.now(),
    ...(extras?.bodyWeightKg != null
      ? { bodyWeightKg: extras.bodyWeightKg }
      : {}),
    ...(extras?.perceivedEffort != null
      ? { perceivedEffort: extras.perceivedEffort }
      : {}),
    ...(extras?.sessionNotes != null
      ? { sessionNotes: extras.sessionNotes }
      : {}),
  });
  queueCloudSync();
}

export async function discardSession(sessionId: string): Promise<void> {
  const ses = await db.sessionExercises
    .where("sessionId")
    .equals(sessionId)
    .toArray();
  const seIds = ses.map((s) => s.id);
  await db.transaction(
    "rw",
    db.sessions,
    db.sessionExercises,
    db.sets,
    async () => {
      for (const seId of seIds) {
        await db.sets.where("sessionExerciseId").equals(seId).delete();
      }
      await db.sessionExercises.where("sessionId").equals(sessionId).delete();
      await db.sessions.delete(sessionId);
    },
  );
  queueCloudSync();
}

/** Delete a completed (or in-progress) workout session. */
export async function deleteSession(sessionId: string): Promise<void> {
  await discardSession(sessionId);
}

export async function getLastPerformance(
  exerciseId: string,
): Promise<{ weight: number; reps: number; durationSec: number } | null> {
  const sessionExercises = await db.sessionExercises
    .where("exerciseId")
    .equals(exerciseId)
    .toArray();

  if (sessionExercises.length === 0) return null;

  const sessionIds = [...new Set(sessionExercises.map((se) => se.sessionId))];
  const sessions = await db.sessions.bulkGet(sessionIds);
  const completed = sessions
    .filter((s): s is WorkoutSession => !!s && s.completedAt != null)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  for (const session of completed) {
    const se = sessionExercises.find((x) => x.sessionId === session.id);
    if (!se) continue;
    const sets = await db.sets
      .where("sessionExerciseId")
      .equals(se.id)
      .filter((s) => s.completed && (s.weight > 0 || s.reps > 0 || s.durationSec > 0))
      .toArray();
    if (sets.length === 0) continue;
    const best = sets.sort((a, b) => b.setNumber - a.setNumber)[0];
    return {
      weight: best.weight,
      reps: best.reps,
      durationSec: best.durationSec ?? 0,
    };
  }
  return null;
}

export type ProgressPoint = {
  date: number;
  bestWeight: number;
  volume: number;
};

export async function getExerciseProgress(
  exerciseId: string,
  limit = 12,
): Promise<ProgressPoint[]> {
  const sessionExercises = await db.sessionExercises
    .where("exerciseId")
    .equals(exerciseId)
    .toArray();

  const points: ProgressPoint[] = [];

  for (const se of sessionExercises) {
    const session = await db.sessions.get(se.sessionId);
    if (!session?.completedAt) continue;
    const sets = await db.sets
      .where("sessionExerciseId")
      .equals(se.id)
      .filter((s) => s.completed)
      .toArray();
    if (sets.length === 0) continue;
    const bestWeight = Math.max(...sets.map((s) => s.weight), 0);
    const volume = sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
    points.push({
      date: session.completedAt,
      bestWeight,
      volume,
    });
  }

  return points.sort((a, b) => a.date - b.date).slice(-limit);
}

export async function getSessionDetail(sessionId: string): Promise<{
  session: WorkoutSession;
  exercises: {
    sessionExercise: SessionExercise;
    exercise: Exercise | undefined;
    sets: SetLog[];
  }[];
  template?: WorkoutTemplate;
} | null> {
  const session = await db.sessions.get(sessionId);
  if (!session) return null;

  const sessionExercises = await db.sessionExercises
    .where("sessionId")
    .equals(sessionId)
    .sortBy("order");

  const exercises = await Promise.all(
    sessionExercises.map(async (sessionExercise) => {
      const exercise = await db.exercises.get(sessionExercise.exerciseId);
      const sets = await db.sets
        .where("sessionExerciseId")
        .equals(sessionExercise.id)
        .sortBy("setNumber");
      return { sessionExercise, exercise, sets };
    }),
  );

  const template = session.templateId
    ? await db.templates.get(session.templateId)
    : undefined;

  return { session, exercises, template };
}

/** Group session exercises for display: warm-ups, then working blocks with supersets. */
export type WorkoutBlock =
  | {
      kind: "warmup";
      items: SessionExercise[];
    }
  | {
      kind: "single";
      item: SessionExercise;
    }
  | {
      kind: "superset";
      group: string;
      items: SessionExercise[];
    };

export function groupSessionExercises(
  exercises: SessionExercise[],
): WorkoutBlock[] {
  const warmups = exercises.filter((e) => e.isWarmup);
  const working = exercises.filter((e) => !e.isWarmup);
  const blocks: WorkoutBlock[] = [];

  if (warmups.length) {
    blocks.push({ kind: "warmup", items: warmups });
  }

  let i = 0;
  while (i < working.length) {
    const current = working[i];
    if (current.supersetGroup) {
      const group = current.supersetGroup;
      const items: SessionExercise[] = [];
      while (
        i < working.length &&
        working[i].supersetGroup === group
      ) {
        items.push(working[i]);
        i++;
      }
      blocks.push({ kind: "superset", group, items });
    } else {
      blocks.push({ kind: "single", item: current });
      i++;
    }
  }

  return blocks;
}

function optionalNumber(value: number | undefined): number | undefined {
  if (value == null || Number.isNaN(value)) return undefined;
  return value;
}

export async function upsertMeasurement(
  input: MeasurementInput,
): Promise<string> {
  const existing = await db.measurements
    .where("dateKey")
    .equals(input.dateKey)
    .first();
  const now = Date.now();
  const payload = {
    dateKey: input.dateKey,
    bodyWeightKg: optionalNumber(input.bodyWeightKg),
    bodyFatPct: optionalNumber(input.bodyFatPct),
    chestCm: optionalNumber(input.chestCm),
    waistCm: optionalNumber(input.waistCm),
    abdomenCm: optionalNumber(input.abdomenCm),
    hipsCm: optionalNumber(input.hipsCm),
    leftArmCm: optionalNumber(input.leftArmCm),
    rightArmCm: optionalNumber(input.rightArmCm),
    leftThighCm: optionalNumber(input.leftThighCm),
    rightThighCm: optionalNumber(input.rightThighCm),
    notes: input.notes ?? "",
    updatedAt: now,
  };

  if (existing) {
    await db.measurements.update(existing.id, payload);
    queueCloudSync();
    return existing.id;
  }

  const id = createId();
  await db.measurements.add({
    id,
    ...payload,
    createdAt: now,
  });
  queueCloudSync();
  return id;
}

export async function deleteMeasurement(id: string): Promise<void> {
  await db.measurements.delete(id);
  queueCloudSync();
}

/** Most recent check-in strictly before `dateKey`. */
export async function getPreviousMeasurement(
  dateKey: string,
): Promise<BodyMeasurement | undefined> {
  const prior = await db.measurements
    .where("dateKey")
    .below(dateKey)
    .sortBy("dateKey");
  return prior.at(-1);
}

export async function getMeasurementForDate(
  dateKey: string,
): Promise<BodyMeasurement | undefined> {
  return db.measurements.where("dateKey").equals(dateKey).first();
}

export async function getSessionsForDate(
  dateKey: string,
): Promise<WorkoutSession[]> {
  return db.sessions.where("dateKey").equals(dateKey).sortBy("startedAt");
}

export type CalendarDaySummary = {
  dateKey: string;
  workoutCount: number;
  hasMeasurement: boolean;
  dayTypes: DayType[];
};

export async function getMonthSummaries(
  year: number,
  monthIndex: number,
): Promise<Map<string, CalendarDaySummary>> {
  const start = toDateKey(new Date(year, monthIndex, 1));
  const end = toDateKey(new Date(year, monthIndex + 1, 0));

  const sessions = await db.sessions
    .where("dateKey")
    .between(start, end, true, true)
    .toArray();
  const measurements = await db.measurements
    .where("dateKey")
    .between(start, end, true, true)
    .toArray();

  const map = new Map<string, CalendarDaySummary>();

  for (const s of sessions) {
    const key = s.dateKey || toDateKey(new Date(s.startedAt));
    const current = map.get(key) ?? {
      dateKey: key,
      workoutCount: 0,
      hasMeasurement: false,
      dayTypes: [],
    };
    if (s.completedAt) {
      current.workoutCount += 1;
      if (!current.dayTypes.includes(s.dayType)) {
        current.dayTypes.push(s.dayType);
      }
    }
    map.set(key, current);
  }

  for (const m of measurements) {
    const current = map.get(m.dateKey) ?? {
      dateKey: m.dateKey,
      workoutCount: 0,
      hasMeasurement: false,
      dayTypes: [],
    };
    current.hasMeasurement = true;
    map.set(m.dateKey, current);
  }

  return map;
}

export type BodyProgressPoint = {
  dateKey: string;
  bodyWeightKg?: number;
  waistCm?: number;
  abdomenCm?: number;
  chestCm?: number;
  bodyFatPct?: number;
};

export async function getBodyProgress(
  limit = 30,
): Promise<BodyProgressPoint[]> {
  const all = await db.measurements.orderBy("dateKey").toArray();
  return all.slice(-limit).map((m) => ({
    dateKey: m.dateKey,
    bodyWeightKg: m.bodyWeightKg,
    waistCm: m.waistCm,
    abdomenCm: m.abdomenCm,
    chestCm: m.chestCm,
    bodyFatPct: m.bodyFatPct,
  }));
}

/** Format a signed delta for UI (e.g. +0.4, −1.2). */
export function formatDelta(
  current?: number,
  previous?: number,
): string | null {
  if (current == null || previous == null) return null;
  const d = Math.round((current - previous) * 10) / 10;
  if (d === 0) return "0";
  return d > 0 ? `+${d}` : `${d}`;
}

