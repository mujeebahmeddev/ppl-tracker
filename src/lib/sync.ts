import { db } from "./db";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import type {
  BodyMeasurement,
  Exercise,
  SessionExercise,
  SetLog,
  WorkoutSession,
} from "./types";

export type SyncStatus = "idle" | "syncing" | "ok" | "error";

type SyncListener = (status: SyncStatus, message?: string) => void;

let timer: ReturnType<typeof setTimeout> | null = null;
let inflight: Promise<void> | null = null;
let listeners = new Set<SyncListener>();
let lastStatus: SyncStatus = "idle";
let lastMessage: string | undefined;

export function subscribeSyncStatus(listener: SyncListener): () => void {
  listeners.add(listener);
  listener(lastStatus, lastMessage);
  return () => listeners.delete(listener);
}

function setStatus(status: SyncStatus, message?: string) {
  lastStatus = status;
  lastMessage = message;
  for (const listener of listeners) listener(status, message);
}

/** Debounced push+pull when signed in. Safe no-op offline / logged out. */
export function queueCloudSync(delayMs = 900): void {
  if (!isSupabaseConfigured()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    void runCloudSync().catch(() => {
      /* status already set */
    });
  }, delayMs);
}

export async function runCloudSync(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  if (inflight) return inflight;

  inflight = (async () => {
    const supabase = getSupabase();
    if (!supabase) return;

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) return;

    setStatus("syncing");
    try {
      await pullFromCloud(session.user.id);
      await pushToCloud(session.user.id);
      setStatus("ok", `Synced ${new Date().toLocaleTimeString()}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Cloud sync failed";
      console.error("Cloud sync failed", err);
      setStatus("error", message);
      throw err;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

async function pushToCloud(userId: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  const [exercises, sessions, sessionExercises, sets, measurements] =
    await Promise.all([
      db.exercises.toArray(),
      db.sessions.toArray(),
      db.sessionExercises.toArray(),
      db.sets.toArray(),
      db.measurements.toArray(),
    ]);

  const exerciseRows = exercises.map((e) => mapExercise(e, userId));
  const sessionRows = sessions.map((s) => mapSession(s, userId));
  const seRows = sessionExercises.map((se) =>
    mapSessionExercise(se, userId),
  );
  const setRows = sets.map((s) => mapSet(s, userId));
  const measurementRows = measurements.map((m) =>
    mapMeasurement(m, userId),
  );

  await upsertChunks(supabase, "exercises", exerciseRows);
  await upsertChunks(supabase, "sessions", sessionRows);
  await upsertChunks(supabase, "session_exercises", seRows);
  await upsertChunks(supabase, "sets", setRows);
  await upsertChunks(supabase, "measurements", measurementRows);
}

async function pullFromCloud(userId: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  const [exRes, sessRes, seRes, setRes, measRes] = await Promise.all([
    supabase.from("exercises").select("*").eq("user_id", userId),
    supabase.from("sessions").select("*").eq("user_id", userId),
    supabase.from("session_exercises").select("*").eq("user_id", userId),
    supabase.from("sets").select("*").eq("user_id", userId),
    supabase.from("measurements").select("*").eq("user_id", userId),
  ]);

  for (const res of [exRes, sessRes, seRes, setRes, measRes]) {
    if (res.error) throw res.error;
  }

  await db.transaction(
    "rw",
    db.exercises,
    db.sessions,
    db.sessionExercises,
    db.sets,
    db.measurements,
    async () => {
      for (const row of exRes.data ?? []) {
        const local = await db.exercises.get(row.id as string);
        const remote = unmapExercise(row);
        if (!local || (local.createdAt ?? 0) <= (remote.createdAt ?? 0)) {
          await db.exercises.put(remote);
        }
      }

      for (const row of sessRes.data ?? []) {
        const local = await db.sessions.get(row.id as string);
        const remote = unmapSession(row);
        const localStamp = Math.max(
          local?.completedAt ?? 0,
          local?.startedAt ?? 0,
        );
        const remoteStamp = Math.max(
          remote.completedAt ?? 0,
          remote.startedAt ?? 0,
        );
        if (!local || localStamp <= remoteStamp) {
          await db.sessions.put(remote);
        }
      }

      for (const row of seRes.data ?? []) {
        await db.sessionExercises.put(unmapSessionExercise(row));
      }

      for (const row of setRes.data ?? []) {
        await db.sets.put(unmapSet(row));
      }

      for (const row of measRes.data ?? []) {
        const local = await db.measurements.get(row.id as string);
        const remote = unmapMeasurement(row);
        if (!local || (local.updatedAt ?? 0) <= (remote.updatedAt ?? 0)) {
          // Keep one measurement per dateKey locally.
          const sameDay = await db.measurements
            .where("dateKey")
            .equals(remote.dateKey)
            .first();
          if (sameDay && sameDay.id !== remote.id) {
            if ((sameDay.updatedAt ?? 0) > (remote.updatedAt ?? 0)) continue;
            await db.measurements.delete(sameDay.id);
          }
          await db.measurements.put(remote);
        }
      }
    },
  );
}

async function upsertChunks(
  supabase: NonNullable<ReturnType<typeof getSupabase>>,
  table: string,
  rows: Record<string, unknown>[],
  size = 200,
): Promise<void> {
  if (rows.length === 0) return;
  for (let i = 0; i < rows.length; i += size) {
    const chunk = rows.slice(i, i + size);
    const { error } = await supabase.from(table).upsert(chunk, {
      onConflict: "id",
    });
    if (error) throw error;
  }
}

function mapExercise(e: Exercise, userId: string) {
  return {
    id: e.id,
    user_id: userId,
    name: e.name,
    day_type: e.dayType,
    primary_muscle: e.primaryMuscle,
    equipment: e.equipment,
    notes: e.notes,
    video_url: e.videoUrl,
    created_at: e.createdAt,
  };
}

function unmapExercise(row: Record<string, unknown>): Exercise {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    dayType: row.day_type as Exercise["dayType"],
    primaryMuscle: String(row.primary_muscle ?? ""),
    equipment: String(row.equipment ?? ""),
    notes: String(row.notes ?? ""),
    videoUrl: String(row.video_url ?? ""),
    createdAt: Number(row.created_at ?? Date.now()),
  };
}

function mapSession(s: WorkoutSession, userId: string) {
  return {
    id: s.id,
    user_id: userId,
    day_type: s.dayType,
    template_id: s.templateId ?? null,
    started_at: s.startedAt,
    completed_at: s.completedAt ?? null,
    date_key: s.dateKey,
    body_weight_kg: s.bodyWeightKg ?? null,
    perceived_effort: s.perceivedEffort ?? null,
    session_notes: s.sessionNotes ?? null,
  };
}

function unmapSession(row: Record<string, unknown>): WorkoutSession {
  return {
    id: String(row.id),
    dayType: row.day_type as WorkoutSession["dayType"],
    templateId: (row.template_id as string | null) ?? undefined,
    startedAt: Number(row.started_at),
    completedAt: row.completed_at != null ? Number(row.completed_at) : undefined,
    dateKey: String(row.date_key),
    bodyWeightKg:
      row.body_weight_kg != null ? Number(row.body_weight_kg) : undefined,
    perceivedEffort:
      row.perceived_effort != null ? Number(row.perceived_effort) : undefined,
    sessionNotes: (row.session_notes as string | null) ?? undefined,
  };
}

function mapSessionExercise(se: SessionExercise, userId: string) {
  return {
    id: se.id,
    user_id: userId,
    session_id: se.sessionId,
    exercise_id: se.exerciseId,
    order_index: se.order,
    target_sets: se.targetSets,
    target_reps: se.targetReps,
    set_style: se.setStyle,
    is_warmup: se.isWarmup,
    superset_group: se.supersetGroup,
    notes: se.notes,
  };
}

function unmapSessionExercise(row: Record<string, unknown>): SessionExercise {
  return {
    id: String(row.id),
    sessionId: String(row.session_id),
    exerciseId: String(row.exercise_id),
    order: Number(row.order_index ?? 0),
    targetSets: Number(row.target_sets ?? 0),
    targetReps: String(row.target_reps ?? ""),
    setStyle: row.set_style as SessionExercise["setStyle"],
    isWarmup: Boolean(row.is_warmup),
    supersetGroup: (row.superset_group as string | null) ?? null,
    notes: String(row.notes ?? ""),
  };
}

function mapSet(s: SetLog, userId: string) {
  return {
    id: s.id,
    user_id: userId,
    session_exercise_id: s.sessionExerciseId,
    set_number: s.setNumber,
    reps: s.reps,
    weight: s.weight,
    duration_sec: s.durationSec,
    completed: s.completed,
  };
}

function unmapSet(row: Record<string, unknown>): SetLog {
  return {
    id: String(row.id),
    sessionExerciseId: String(row.session_exercise_id),
    setNumber: Number(row.set_number),
    reps: Number(row.reps ?? 0),
    weight: Number(row.weight ?? 0),
    durationSec: Number(row.duration_sec ?? 0),
    completed: Boolean(row.completed),
  };
}

function mapMeasurement(m: BodyMeasurement, userId: string) {
  return {
    id: m.id,
    user_id: userId,
    date_key: m.dateKey,
    body_weight_kg: m.bodyWeightKg ?? null,
    body_fat_pct: m.bodyFatPct ?? null,
    chest_cm: m.chestCm ?? null,
    waist_cm: m.waistCm ?? null,
    abdomen_cm: m.abdomenCm ?? null,
    hips_cm: m.hipsCm ?? null,
    left_arm_cm: m.leftArmCm ?? null,
    right_arm_cm: m.rightArmCm ?? null,
    left_thigh_cm: m.leftThighCm ?? null,
    right_thigh_cm: m.rightThighCm ?? null,
    notes: m.notes ?? "",
    created_at: m.createdAt,
    updated_at: m.updatedAt,
  };
}

function unmapMeasurement(row: Record<string, unknown>): BodyMeasurement {
  return {
    id: String(row.id),
    dateKey: String(row.date_key),
    bodyWeightKg:
      row.body_weight_kg != null ? Number(row.body_weight_kg) : undefined,
    bodyFatPct:
      row.body_fat_pct != null ? Number(row.body_fat_pct) : undefined,
    chestCm: row.chest_cm != null ? Number(row.chest_cm) : undefined,
    waistCm: row.waist_cm != null ? Number(row.waist_cm) : undefined,
    abdomenCm: row.abdomen_cm != null ? Number(row.abdomen_cm) : undefined,
    hipsCm: row.hips_cm != null ? Number(row.hips_cm) : undefined,
    leftArmCm: row.left_arm_cm != null ? Number(row.left_arm_cm) : undefined,
    rightArmCm:
      row.right_arm_cm != null ? Number(row.right_arm_cm) : undefined,
    leftThighCm:
      row.left_thigh_cm != null ? Number(row.left_thigh_cm) : undefined,
    rightThighCm:
      row.right_thigh_cm != null ? Number(row.right_thigh_cm) : undefined,
    notes: String(row.notes ?? ""),
    createdAt: Number(row.created_at ?? Date.now()),
    updatedAt: Number(row.updated_at ?? Date.now()),
  };
}
