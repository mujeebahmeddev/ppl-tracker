"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { VideoLink } from "@/components/VideoLink";
import {
  deleteSession,
  getSessionDetail,
  groupSessionExercises,
} from "@/lib/queries";
import { DAY_LABELS } from "@/lib/types";

export default function HistoryDetailPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const data = useLiveQuery(
    () => getSessionDetail(params.sessionId),
    [params.sessionId],
  );

  const blocks = useMemo(() => {
    if (!data) return [];
    return groupSessionExercises(data.exercises.map((e) => e.sessionExercise));
  }, [data]);

  const byId = useMemo(() => {
    const map = new Map(
      (data?.exercises ?? []).map((e) => [e.sessionExercise.id, e]),
    );
    return map;
  }, [data]);

  if (data === undefined) {
    return <p className="text-[var(--muted)]">Loading…</p>;
  }

  if (!data) {
    return (
      <div className="space-y-4 py-10 text-center">
        <p className="font-display text-xl">Session not found</p>
        <Link href="/history" className="btn-primary inline-flex">
          Back to history
        </Link>
      </div>
    );
  }

  const { session, template } = data;
  const when = session.completedAt ?? session.startedAt;

  async function handleDelete() {
    if (
      !confirm(
        "Delete this workout from history? This cannot be undone.",
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      await deleteSession(params.sessionId);
      router.push("/history");
    } finally {
      setDeleting(false);
    }
  }

  function renderSets(sessionExerciseId: string) {
    const entry = byId.get(sessionExerciseId);
    if (!entry) return null;
    const { sessionExercise, exercise, sets } = entry;
    const completed = sets.filter((s) => s.completed);
    return (
      <div
        key={sessionExercise.id}
        className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg">
              {exercise?.name ?? "Unknown"}
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Target {sessionExercise.targetSets} × {sessionExercise.targetReps}
              {sessionExercise.setStyle !== "reps"
                ? ` · ${sessionExercise.setStyle}`
                : ""}
            </p>
          </div>
          <VideoLink url={exercise?.videoUrl} label="Video" />
        </div>
        <ul className="mt-2 space-y-1 text-sm">
          {completed.length === 0 ? (
            <li className="text-[var(--muted)]">No completed sets</li>
          ) : (
            completed.map((s) => (
              <li key={s.id} className="text-[var(--muted)]">
                Set {s.setNumber}:{" "}
                <span className="text-[var(--foreground)]">
                  {sessionExercise.setStyle === "timed"
                    ? `${s.durationSec || 0}s${s.weight ? ` @ ${s.weight} kg` : ""}`
                    : `${s.weight} kg × ${s.reps}`}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link
          href="/history"
          className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          ← History
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {template?.name ?? DAY_LABELS[session.dayType]}
        </h1>
        <p className="text-sm text-[var(--muted)]">
          {new Date(when).toLocaleString()}
        </p>
        {(session.bodyWeightKg != null ||
          session.perceivedEffort != null ||
          session.sessionNotes) && (
          <div className="rounded-lg bg-[var(--surface-2)]/70 px-3 py-2 text-sm">
            {session.bodyWeightKg != null && (
              <p>Body weight: {session.bodyWeightKg} kg</p>
            )}
            {session.perceivedEffort != null && (
              <p>RPE: {session.perceivedEffort}</p>
            )}
            {session.sessionNotes && (
              <p className="text-[var(--muted)]">{session.sessionNotes}</p>
            )}
          </div>
        )}
      </header>

      {blocks.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No exercises logged.</p>
      ) : (
        <div className="space-y-5">
          {blocks.map((block, idx) => {
            if (block.kind === "warmup") {
              return (
                <section key={`w-${idx}`} className="space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Warm-up
                  </h2>
                  {block.items.map((se) => renderSets(se.id))}
                </section>
              );
            }
            if (block.kind === "superset") {
              return (
                <section key={`s-${idx}`} className="space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Superset {block.group}
                  </h2>
                  {block.items.map((se) => renderSets(se.id))}
                </section>
              );
            }
            return (
              <div key={block.item.id}>{renderSets(block.item.id)}</div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="btn-ghost w-full text-[var(--danger)]"
      >
        {deleting ? "Deleting…" : "Delete workout"}
      </button>
    </div>
  );
}
