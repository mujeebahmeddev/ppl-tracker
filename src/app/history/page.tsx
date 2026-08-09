"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { db } from "@/lib/db";
import { deleteSession } from "@/lib/queries";
import { DAY_LABELS } from "@/lib/types";

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const sessions = useLiveQuery(
    () =>
      db.sessions
        .orderBy("startedAt")
        .reverse()
        .filter((s) => s.completedAt != null)
        .toArray(),
    [],
  );

  const templates = useLiveQuery(() => db.templates.toArray(), []);
  const templateName = (id?: string) =>
    templates?.find((t) => t.id === id)?.name;

  async function handleDelete(sessionId: string, label: string) {
    if (!confirm(`Delete “${label}” from history?`)) return;
    await deleteSession(sessionId);
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          History
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Completed program days.
        </p>
      </header>

      {!sessions ? (
        <p className="text-sm text-[var(--muted)]">Loading…</p>
      ) : sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
          <p className="font-display text-lg">No workouts yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Finish a day from Today and it will show up here.
          </p>
          <Link href="/" className="btn-primary mt-4 inline-flex items-center">
            Start a workout
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
          {sessions.map((session) => {
            const label =
              templateName(session.templateId) ??
              DAY_LABELS[session.dayType];
            return (
              <li
                key={session.id}
                className="flex items-center gap-2 px-3 py-2.5"
              >
                <Link
                  href={`/history/${session.id}`}
                  className="min-w-0 flex-1 py-1 hover:opacity-80"
                >
                  <p className="font-medium">{label}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {formatDate(session.completedAt ?? session.startedAt)} ·{" "}
                    {formatTime(session.completedAt ?? session.startedAt)}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(session.id, label)}
                  className="shrink-0 px-2 py-2 text-sm font-medium text-[var(--danger)]"
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
