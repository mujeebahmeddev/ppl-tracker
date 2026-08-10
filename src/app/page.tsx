"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { db } from "@/lib/db";
import { getActiveSession, startSession } from "@/lib/queries";
import {
  DAY_LABELS,
  WEEKDAY_LABELS,
  weekdayFromDate,
  type DayType,
  type Weekday,
} from "@/lib/types";

export default function TodayPage() {
  const router = useRouter();
  const { user, configured } = useAuth();
  const [starting, setStarting] = useState<string | null>(null);
  const todayWeekday = useMemo(() => weekdayFromDate(), []);

  const active = useLiveQuery(() => getActiveSession(), []);
  const templates = useLiveQuery(
    () => db.templates.orderBy("sortOrder").toArray(),
    [],
  );
  const templateCounts = useLiveQuery(async () => {
    const list = await db.templates.toArray();
    const counts: Record<string, number> = {};
    for (const t of list) {
      counts[t.id] = await db.templateExercises
        .where("templateId")
        .equals(t.id)
        .count();
    }
    return counts;
  }, []);

  const todayTemplate = templates?.find((t) => t.weekday === todayWeekday);

  async function handleStart(dayType: DayType, templateId: string) {
    if (dayType === "rest") return;
    setStarting(templateId);
    try {
      if (active) {
        router.push(`/workout/${active.id}`);
        return;
      }
      const id = await startSession(dayType, templateId);
      router.push(`/workout/${id}`);
    } finally {
      setStarting(null);
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            PPL Tracker
          </p>
          <Link
            href="/account"
            className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
          >
            {user ? "Account" : configured ? "Sign in" : "Cloud"}
          </Link>
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Today
        </h1>
        <p className="max-w-sm text-[var(--muted)]">
          {WEEKDAY_LABELS[todayWeekday]}
          {todayTemplate
            ? ` · ${DAY_LABELS[todayTemplate.dayType]}${todayTemplate.dayType !== "rest" ? ` · ${todayTemplate.name}` : ""}`
            : ""}
        </p>
      </header>

      {active && (
        <button
          type="button"
          onClick={() => router.push(`/workout/${active.id}`)}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-4 text-left transition-transform active:scale-[0.99]"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              In progress
            </p>
            <p className="font-display text-lg">
              {DAY_LABELS[active.dayType]} session
            </p>
          </div>
          <span className="text-sm font-semibold text-[var(--accent)]">
            Resume →
          </span>
        </button>
      )}

      {todayTemplate && todayTemplate.dayType !== "rest" && !active && (
        <button
          type="button"
          disabled={!!starting}
          onClick={() => handleStart(todayTemplate.dayType, todayTemplate.id)}
          className="btn-primary w-full"
        >
          {starting === todayTemplate.id
            ? "Starting…"
            : `Start ${WEEKDAY_LABELS[todayTemplate.weekday]} · ${todayTemplate.name}`}
        </button>
      )}

      {todayTemplate?.dayType === "rest" && (
        <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface)] px-4 py-6 text-center">
          <p className="font-display text-xl">Sunday · Rest</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Recovery day — no programmed lifts.
          </p>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          Weekly schedule
        </h2>
        {!templates?.length ? (
          <p className="text-sm text-[var(--muted)]">Loading program…</p>
        ) : (
          <ul className="space-y-2">
            {templates.map((tpl) => {
              const isToday = tpl.weekday === todayWeekday;
              const isRest = tpl.dayType === "rest";
              return (
                <li key={tpl.id}>
                  {isRest ? (
                    <div
                      className={`flex min-h-16 items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                        isToday
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                          : "border-[var(--line)] bg-[var(--surface)]"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                          {WEEKDAY_LABELS[tpl.weekday as Weekday]}
                          {isToday ? " · Today" : ""}
                        </p>
                        <p className="font-display text-lg tracking-tight">
                          Rest
                        </p>
                      </div>
                      <span className="text-sm text-[var(--muted)]">Off</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!!starting}
                      onClick={() => handleStart(tpl.dayType, tpl.id)}
                      className={`flex w-full min-h-16 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors hover:border-[var(--accent)] ${
                        isToday
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                          : "border-[var(--line)] bg-[var(--surface)]"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                          {WEEKDAY_LABELS[tpl.weekday]}
                          {isToday ? " · Today" : ""}
                        </p>
                        <p className="font-display text-lg tracking-tight">
                          {DAY_LABELS[tpl.dayType]} · {tpl.name}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          {templateCounts?.[tpl.id] != null
                            ? `${templateCounts[tpl.id]} movements`
                            : ""}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-medium text-[var(--muted)]">
                        {starting === tpl.id ? "Starting…" : "Start"}
                      </span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
