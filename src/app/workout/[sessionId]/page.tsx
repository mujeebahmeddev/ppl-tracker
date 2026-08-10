"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DayTypeFilter } from "@/components/DayTypeFilter";
import { Sheet } from "@/components/Sheet";
import { db } from "@/lib/db";
import {
  addExerciseToSession,
  addSetToSessionExercise,
  completeSession,
  discardSession,
  getLastPerformance,
  groupSessionExercises,
  removeExerciseFromSession,
  removeSetFromSessionExercise,
  updateSet,
} from "@/lib/queries";
import { VideoLink } from "@/components/VideoLink";
import type {
  DayType,
  Exercise,
  SessionExercise,
  SetLog,
  SetStyle,
} from "@/lib/types";
import { DAY_LABELS } from "@/lib/types";

export default function WorkoutPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishWeight, setFinishWeight] = useState("");
  const [finishRpe, setFinishRpe] = useState("");
  const [finishNotes, setFinishNotes] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [dayFilterOverride, setDayFilterOverride] = useState<
    Exclude<DayType, "rest"> | "all" | null
  >(null);
  const [flashId, setFlashId] = useState<string | null>(null);

  const session = useLiveQuery(() => db.sessions.get(sessionId), [sessionId]);
  const template = useLiveQuery(async () => {
    if (!session?.templateId) return undefined;
    return db.templates.get(session.templateId);
  }, [session?.templateId]);
  const sessionExercises = useLiveQuery(
    () =>
      db.sessionExercises.where("sessionId").equals(sessionId).sortBy("order"),
    [sessionId],
  );
  const allExercises = useLiveQuery(
    () => db.exercises.orderBy("name").toArray(),
    [],
  );
  const allSets = useLiveQuery(async () => {
    if (!sessionExercises) return [];
    const ids = sessionExercises.map((se) => se.id);
    if (ids.length === 0) return [];
    const sets = await db.sets.where("sessionExerciseId").anyOf(ids).toArray();
    return sets.sort((a, b) => a.setNumber - b.setNumber);
  }, [sessionExercises]);

  const dayFilter: Exclude<DayType, "rest"> | "all" =
    dayFilterOverride ??
    (session?.dayType === "rest" ? "all" : (session?.dayType ?? "all"));

  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const e of allExercises ?? []) map.set(e.id, e);
    return map;
  }, [allExercises]);

  const setsBySe = useMemo(() => {
    const map = new Map<string, SetLog[]>();
    for (const set of allSets ?? []) {
      const list = map.get(set.sessionExerciseId) ?? [];
      list.push(set);
      map.set(set.sessionExerciseId, list);
    }
    return map;
  }, [allSets]);

  const blocks = useMemo(
    () => groupSessionExercises(sessionExercises ?? []),
    [sessionExercises],
  );

  const progress = useMemo(() => {
    const sets = allSets ?? [];
    if (!sets.length) return { done: 0, total: 0 };
    const done = sets.filter((s) => s.completed).length;
    return { done, total: sets.length };
  }, [allSets]);

  const availableToAdd = useMemo(() => {
    const used = new Set((sessionExercises ?? []).map((se) => se.exerciseId));
    return (allExercises ?? []).filter((e) => {
      if (used.has(e.id)) return false;
      if (dayFilter !== "all" && e.dayType !== dayFilter) return false;
      return true;
    });
  }, [allExercises, sessionExercises, dayFilter]);

  if (session === undefined) {
    return <p className="text-[var(--muted)]">Loading workout…</p>;
  }

  if (!session) {
    return (
      <div className="space-y-4 py-10 text-center">
        <p className="font-display text-xl">Session not found</p>
        <Link href="/" className="btn-primary inline-flex items-center">
          Back to Today
        </Link>
      </div>
    );
  }

  const sessionCompleted = !!session.completedAt;
  const sessionDayType = session.dayType;

  async function handleComplete() {
    setFinishing(true);
    try {
      const weight = Number(finishWeight);
      const rpe = Number(finishRpe);
      await completeSession(sessionId, {
        bodyWeightKg:
          finishWeight.trim() && Number.isFinite(weight) ? weight : undefined,
        perceivedEffort:
          finishRpe.trim() && Number.isFinite(rpe) ? rpe : undefined,
        sessionNotes: finishNotes.trim() || undefined,
      });
      setFinishOpen(false);
      router.push(`/history/${sessionId}`);
    } finally {
      setFinishing(false);
    }
  }

  async function handleDiscard() {
    if (!confirm("Discard this workout? Logged sets will be lost.")) return;
    await discardSession(sessionId);
    router.push("/");
  }

  async function handleAddExercise(exerciseId: string) {
    await addExerciseToSession(sessionId, exerciseId);
    setAddOpen(false);
  }

  function renderExerciseCard(se: SessionExercise, nested = false) {
    const exercise = exerciseMap.get(se.exerciseId);
    const sets = setsBySe.get(se.id) ?? [];
    return (
      <div
        key={se.id}
        className={
          nested
            ? "rounded-lg bg-[var(--surface)] p-3"
            : "rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
        }
      >
        <div className="mb-3">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h3 className="font-display text-lg tracking-tight">
              {exercise?.name ?? "Unknown"}
            </h3>
            <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              {se.targetSets} × {se.targetReps}
            </span>
            {se.setStyle !== "reps" && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                {se.setStyle}
              </span>
            )}
          </div>
          {exercise && (
            <p className="text-xs text-[var(--muted)]">
              {exercise.primaryMuscle} · {exercise.equipment}
            </p>
          )}
          {(se.notes || exercise?.notes) && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              {se.notes || exercise?.notes}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <VideoLink url={exercise?.videoUrl} />
            {!sessionCompleted && (
              <button
                type="button"
                onClick={() => {
                  if (
                    !confirm(
                      `Remove ${exercise?.name ?? "this exercise"} from this workout?`,
                    )
                  ) {
                    return;
                  }
                  void removeExerciseFromSession(se.id);
                }}
                className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-[var(--danger)]"
              >
                Remove
              </button>
            )}
          </div>
        </div>
        <SetTable
          sets={sets}
          exerciseId={se.exerciseId}
          sessionExerciseId={se.id}
          setStyle={se.setStyle}
          flashId={flashId}
          onFlash={setFlashId}
          disabled={sessionCompleted}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Live workout
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {template?.name ?? DAY_LABELS[sessionDayType]}
            </h1>
          </div>
          <Link href="/" className="btn-ghost shrink-0">
            Exit
          </Link>
        </div>
        {progress.total > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[var(--muted)]">
              <span>
                {progress.done} / {progress.total} sets
              </span>
              <span>
                {Math.round((progress.done / progress.total) * 100)}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                style={{
                  width: `${(progress.done / progress.total) * 100}%`,
                }}
              />
            </div>
          </div>
        )}
      </header>

      {!sessionExercises?.length ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
          <p className="font-display text-lg">No exercises yet</p>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-primary mt-4"
          >
            + Add exercise
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {blocks.map((block, idx) => {
            if (block.kind === "warmup") {
              return (
                <section key={`warmup-${idx}`} className="space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Warm-up
                  </h2>
                  <div className="space-y-3">
                    {block.items.map((se) => renderExerciseCard(se))}
                  </div>
                </section>
              );
            }
            if (block.kind === "superset") {
              return (
                <section
                  key={`ss-${block.group}-${idx}`}
                  className="space-y-2 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/40 p-3"
                >
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Superset {block.group}
                  </h2>
                  <div className="space-y-3">
                    {block.items.map((se) => renderExerciseCard(se, true))}
                  </div>
                </section>
              );
            }
            return (
              <div key={block.item.id}>{renderExerciseCard(block.item)}</div>
            );
          })}
        </div>
      )}

      {!sessionCompleted && (
        <div className="workout-dock">
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-ghost w-full border border-[var(--line)] bg-[var(--surface)] shadow-sm"
          >
            + Add exercise
          </button>
          <button
            type="button"
            onClick={() => setFinishOpen(true)}
            className="btn-primary w-full shadow-md"
          >
            Complete workout
          </button>
          <button
            type="button"
            onClick={handleDiscard}
            className="btn-ghost w-full text-[var(--danger)]"
          >
            Discard
          </button>
        </div>
      )}

      <Sheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add exercise"
      >
        <div className="mb-4">
          <DayTypeFilter
            value={dayFilter}
            onChange={(value) => setDayFilterOverride(value)}
          />
        </div>
        {availableToAdd.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No more exercises match this filter.
          </p>
        ) : (
          <ul className="max-h-72 space-y-1 overflow-y-auto">
            {availableToAdd.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => handleAddExercise(e.id)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left hover:bg-[var(--surface-2)]"
                >
                  <span>
                    <span className="block font-medium">{e.name}</span>
                    <span className="text-xs text-[var(--muted)]">
                      {DAY_LABELS[e.dayType]} · {e.primaryMuscle}
                    </span>
                  </span>
                  <span className="text-[var(--accent)]">Add</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <Sheet
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        title="Finish workout"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">
            Optional details saved with this session.
          </p>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              Body weight (kg)
            </span>
            <input
              inputMode="decimal"
              value={finishWeight}
              onChange={(e) => setFinishWeight(e.target.value)}
              className="field-input"
              placeholder="Optional"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              RPE (1–10)
            </span>
            <input
              inputMode="numeric"
              value={finishRpe}
              onChange={(e) => setFinishRpe(e.target.value)}
              className="field-input"
              placeholder="How hard was it?"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              Session notes
            </span>
            <textarea
              value={finishNotes}
              onChange={(e) => setFinishNotes(e.target.value)}
              className="field-input min-h-24 resize-y"
              rows={3}
              placeholder="Energy, pain, PRs…"
            />
          </label>
          <button
            type="button"
            disabled={finishing}
            onClick={handleComplete}
            className="btn-primary w-full"
          >
            {finishing ? "Saving…" : "Save & complete"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function SetTable({
  sets,
  exerciseId,
  sessionExerciseId,
  setStyle,
  flashId,
  onFlash,
  disabled,
}: {
  sets: SetLog[];
  exerciseId: string;
  sessionExerciseId: string;
  setStyle: SetStyle;
  flashId: string | null;
  onFlash: (id: string | null) => void;
  disabled?: boolean;
}) {
  const prefills = useLiveQuery(
    () => getLastPerformance(exerciseId),
    [exerciseId],
  );
  const hintReady = prefills !== undefined;
  const hint = prefills ?? null;
  const timed = setStyle === "timed";
  const amrap = setStyle === "amrap";

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[2rem_1fr_1fr_2.75rem_2.5rem] gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
        <span>#</span>
        <span>{timed ? "sec" : "kg"}</span>
        <span>{timed ? "kg" : amrap ? "reps+" : "reps"}</span>
        <span className="text-center">Done</span>
        <span />
      </div>
      {hint && (
        <p className="text-xs text-[var(--muted)]">
          Last:{" "}
          {timed
            ? `${hint.durationSec || "—"}s`
            : `${hint.weight} kg × ${hint.reps}`}
        </p>
      )}
      {hintReady && sets.length === 0 && (
        <p className="py-2 text-sm text-[var(--muted)]">
          No sets yet — tap + Add set.
        </p>
      )}
      {hintReady &&
        sets.map((set) => (
          <SetRow
            key={`${set.id}-${hint ? `${hint.weight}x${hint.reps}x${hint.durationSec}` : "none"}`}
            set={set}
            hint={hint}
            setStyle={setStyle}
            disabled={disabled}
            canRemove={!disabled}
            flashed={flashId === set.id}
            onCompleteFlash={() => {
              onFlash(set.id);
              window.setTimeout(() => onFlash(null), 300);
            }}
            onRemove={() => {
              void removeSetFromSessionExercise(set.id);
            }}
          />
        ))}
      {!disabled && (
        <button
          type="button"
          onClick={() => addSetToSessionExercise(sessionExerciseId)}
          className="btn-ghost w-full border border-dashed border-[var(--line)] text-[var(--accent)]"
        >
          + Add set
        </button>
      )}
    </div>
  );
}

function initialFieldValue(
  stored: number,
  completed: boolean,
  hintValue: number | undefined,
) {
  if (stored > 0) return String(stored);
  if (!completed && hintValue != null && hintValue > 0) return String(hintValue);
  return "";
}

function SetRow({
  set,
  hint,
  setStyle,
  disabled,
  canRemove,
  flashed,
  onCompleteFlash,
  onRemove,
}: {
  set: SetLog;
  hint: { weight: number; reps: number; durationSec: number } | null;
  setStyle: SetStyle;
  disabled?: boolean;
  canRemove?: boolean;
  flashed: boolean;
  onCompleteFlash: () => void;
  onRemove: () => void;
}) {
  const timed = setStyle === "timed";
  const [weight, setWeight] = useState(() =>
    initialFieldValue(set.weight, set.completed, hint?.weight),
  );
  const [reps, setReps] = useState(() =>
    initialFieldValue(set.reps, set.completed, hint?.reps),
  );
  const [duration, setDuration] = useState(() =>
    initialFieldValue(set.durationSec ?? 0, set.completed, hint?.durationSec),
  );

  async function persist(
    partial: Partial<
      Pick<SetLog, "reps" | "weight" | "durationSec" | "completed">
    >,
  ) {
    await updateSet(set.id, partial);
  }

  async function toggleComplete() {
    if (disabled) return;
    const w = Number(weight) || 0;
    const r = Number(reps) || 0;
    const d = Number(duration) || 0;
    const next = !set.completed;
    await persist({
      weight: w,
      reps: r,
      durationSec: d,
      completed: next,
    });
    if (next) onCompleteFlash();
  }

  return (
    <div
      className={`grid grid-cols-[2rem_1fr_1fr_2.75rem_2.5rem] items-center gap-2 ${
        flashed ? "set-complete-flash" : ""
      }`}
    >
      <span className="text-sm text-[var(--muted)]">{set.setNumber}</span>
      {timed ? (
        <>
          <input
            inputMode="numeric"
            disabled={disabled}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            onBlur={() => persist({ durationSec: Number(duration) || 0 })}
            className="field-input min-h-12 py-2"
            placeholder="sec"
          />
          <input
            inputMode="decimal"
            disabled={disabled}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onBlur={() => persist({ weight: Number(weight) || 0 })}
            className="field-input min-h-12 py-2"
            placeholder="kg"
          />
        </>
      ) : (
        <>
          <input
            inputMode="decimal"
            disabled={disabled}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onBlur={() => persist({ weight: Number(weight) || 0 })}
            className="field-input min-h-12 py-2"
            placeholder="0"
          />
          <input
            inputMode="numeric"
            disabled={disabled}
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            onBlur={() => persist({ reps: Number(reps) || 0 })}
            className="field-input min-h-12 py-2"
            placeholder={setStyle === "amrap" ? "max" : "0"}
          />
        </>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={toggleComplete}
        aria-label={set.completed ? "Uncomplete set" : "Complete set"}
        className={`flex h-12 items-center justify-center rounded-lg text-base font-bold transition-colors active:scale-95 ${
          set.completed
            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
            : "bg-[var(--surface-2)] text-[var(--muted)]"
        }`}
      >
        ✓
      </button>
      {canRemove ? (
        <button
          type="button"
          onClick={() => {
            if (!confirm(`Remove set ${set.setNumber}?`)) return;
            onRemove();
          }}
          aria-label={`Remove set ${set.setNumber}`}
          className="flex h-12 items-center justify-center rounded-lg text-lg font-medium text-[var(--danger)] active:scale-95"
        >
          ×
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}
