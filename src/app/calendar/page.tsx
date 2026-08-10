"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MeasurementForm } from "@/components/MeasurementForm";
import { PreviousCheckIn } from "@/components/PreviousCheckIn";
import { Sheet } from "@/components/Sheet";
import {
  addMonths,
  formatDateKey,
  monthGrid,
  monthLabel,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "@/lib/dates";
import { db } from "@/lib/db";
import {
  getActiveSession,
  getMeasurementForDate,
  getMonthSummaries,
  getPreviousMeasurement,
  getSessionsForDate,
  startSession,
  upsertMeasurement,
} from "@/lib/queries";
import {
  DAY_LABELS,
  WEEKDAY_LABELS,
  weekdayFromDate,
  type DayType,
  type MeasurementInput,
} from "@/lib/types";

const WEEK_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function PriorWorkouts({ beforeDateKey }: { beforeDateKey: string }) {
  const prior = useLiveQuery(async () => {
    const sessions = await db.sessions
      .where("dateKey")
      .below(beforeDateKey)
      .toArray();
    return sessions
      .filter((s) => s.completedAt != null)
      .sort(
        (a, b) =>
          b.dateKey.localeCompare(a.dateKey) || b.startedAt - a.startedAt,
      )
      .slice(0, 3);
  }, [beforeDateKey]);

  if (!prior?.length) {
    return (
      <p className="text-sm text-[var(--muted)]">No earlier workouts logged.</p>
    );
  }

  return (
    <ul className="space-y-2">
      {prior.map((s) => (
        <li key={s.id}>
          <Link
            href={`/history/${s.id}`}
            className="flex items-center justify-between rounded-lg bg-[var(--surface-2)]/70 px-3 py-2.5 text-sm"
          >
            <span>
              <span className="font-medium">
                {DAY_LABELS[s.dayType as DayType]}
              </span>
              <span className="mt-0.5 block text-xs text-[var(--muted)]">
                {formatDateKey(s.dateKey)}
                {s.bodyWeightKg != null ? ` · ${s.bodyWeightKg} kg` : ""}
                {s.perceivedEffort != null ? ` · RPE ${s.perceivedEffort}` : ""}
              </span>
            </span>
            <span className="text-[var(--muted)]">View</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function CalendarPage() {
  const router = useRouter();
  const todayKey = useMemo(() => toDateKey(), []);
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [measureOpen, setMeasureOpen] = useState(false);
  const [starting, setStarting] = useState(false);

  const year = cursor.getFullYear();
  const monthIndex = cursor.getMonth();

  const summaries = useLiveQuery(
    () => getMonthSummaries(year, monthIndex),
    [year, monthIndex],
  );
  const daySessions = useLiveQuery(
    () => getSessionsForDate(selectedKey),
    [selectedKey],
  );
  const dayMeasurement = useLiveQuery(
    () => getMeasurementForDate(selectedKey),
    [selectedKey],
  );
  const previousMeasurement = useLiveQuery(
    () => getPreviousMeasurement(selectedKey),
    [selectedKey],
  );
  const templates = useLiveQuery(
    () => db.templates.orderBy("sortOrder").toArray(),
    [],
  );
  const active = useLiveQuery(() => getActiveSession(), []);

  const cells = useMemo(() => monthGrid(cursor), [cursor]);
  const selectedWeekday = weekdayFromDate(parseDateKey(selectedKey));
  const planned = templates?.find((t) => t.weekday === selectedWeekday);

  async function handleStartPlanned() {
    if (!planned || planned.dayType === "rest") return;
    setStarting(true);
    try {
      if (active) {
        router.push(`/workout/${active.id}`);
        return;
      }
      const id = await startSession(
        planned.dayType,
        planned.id,
        selectedKey,
      );
      router.push(`/workout/${id}`);
    } finally {
      setStarting(false);
    }
  }

  async function saveMeasurement(input: MeasurementInput) {
    await upsertMeasurement(input);
    setMeasureOpen(false);
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Calendar
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Workouts and body measurements by day.
        </p>
      </header>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className="btn-ghost px-3"
          onClick={() => setCursor((c) => addMonths(c, -1))}
        >
          ←
        </button>
        <p className="font-display text-lg tracking-tight">
          {monthLabel(cursor)}
        </p>
        <button
          type="button"
          className="btn-ghost px-3"
          onClick={() => setCursor((c) => addMonths(c, 1))}
        >
          →
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        <div className="grid grid-cols-7 border-b border-[var(--line)] text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
          {WEEK_HEADERS.map((h) => (
            <div key={h} className="py-2">
              {h}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((key, idx) => {
            if (!key) {
              return <div key={`pad-${idx}`} className="min-h-14 bg-[var(--surface-2)]/30" />;
            }
            const day = Number(key.slice(-2));
            const summary = summaries?.get(key);
            const selected = key === selectedKey;
            const isToday = key === todayKey;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedKey(key)}
                className={`relative min-h-14 border-t border-[var(--line)] p-1.5 text-left transition-colors ${
                  idx % 7 !== 6 ? "border-r border-[var(--line)]" : ""
                } ${selected ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--surface-2)]/50"}`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-sm ${
                    isToday
                      ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                      : "text-[var(--foreground)]"
                  }`}
                >
                  {day}
                </span>
                <div className="mt-1 flex flex-wrap gap-0.5">
                  {summary && summary.workoutCount > 0 && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                  )}
                  {summary?.hasMeasurement && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--foreground)]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex gap-4 text-xs text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" /> Workout
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--foreground)]" /> Body check-in
        </span>
      </div>

      <section className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            {WEEKDAY_LABELS[selectedWeekday]}
          </p>
          <h2 className="font-display text-xl tracking-tight">
            {formatDateKey(selectedKey)}
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Planned:{" "}
            {planned
              ? `${DAY_LABELS[planned.dayType]}${planned.dayType !== "rest" ? ` · ${planned.name}` : ""}`
              : "—"}
          </p>
        </div>

        {planned && planned.dayType !== "rest" && (
          <button
            type="button"
            disabled={starting}
            onClick={handleStartPlanned}
            className="btn-primary w-full"
          >
            {starting
              ? "Starting…"
              : active
                ? "Resume active workout"
                : `Start ${planned.name}`}
          </button>
        )}

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Workouts
          </h3>
          {!daySessions?.length ? (
            <p className="text-sm text-[var(--muted)]">No sessions this day.</p>
          ) : (
            <ul className="space-y-2">
              {daySessions.map((s) => (
                <li key={s.id}>
                  <Link
                    href={
                      s.completedAt
                        ? `/history/${s.id}`
                        : `/workout/${s.id}`
                    }
                    className="flex items-center justify-between rounded-lg bg-[var(--surface-2)]/70 px-3 py-3"
                  >
                    <span>
                      <span className="block font-medium">
                        {DAY_LABELS[s.dayType as DayType]}
                      </span>
                      <span className="text-xs text-[var(--muted)]">
                        {s.completedAt
                          ? `Done${s.bodyWeightKg ? ` · ${s.bodyWeightKg} kg` : ""}${s.perceivedEffort ? ` · RPE ${s.perceivedEffort}` : ""}`
                          : "In progress"}
                      </span>
                    </span>
                    <span className="text-sm text-[var(--muted)]">
                      {s.completedAt ? "View" : "Open"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Measurements
            </h3>
            <button
              type="button"
              onClick={() => setMeasureOpen(true)}
              className="text-sm font-medium text-[var(--accent)]"
            >
              {dayMeasurement ? "Edit" : "Log"}
            </button>
          </div>
          {!dayMeasurement ? (
            <p className="text-sm text-[var(--muted)]">
              No body check-in logged.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {dayMeasurement.bodyWeightKg != null && (
                <li>Weight: {dayMeasurement.bodyWeightKg} kg</li>
              )}
              {dayMeasurement.bodyFatPct != null && (
                <li>BF%: {dayMeasurement.bodyFatPct}</li>
              )}
              {dayMeasurement.waistCm != null && (
                <li>Waist: {dayMeasurement.waistCm} cm</li>
              )}
              {dayMeasurement.abdomenCm != null && (
                <li>Abdomen: {dayMeasurement.abdomenCm} cm</li>
              )}
              {dayMeasurement.chestCm != null && (
                <li>Chest: {dayMeasurement.chestCm} cm</li>
              )}
              {dayMeasurement.hipsCm != null && (
                <li>Hips: {dayMeasurement.hipsCm} cm</li>
              )}
              {dayMeasurement.leftArmCm != null && (
                <li>L arm: {dayMeasurement.leftArmCm} cm</li>
              )}
              {dayMeasurement.rightArmCm != null && (
                <li>R arm: {dayMeasurement.rightArmCm} cm</li>
              )}
              {dayMeasurement.leftThighCm != null && (
                <li>L thigh: {dayMeasurement.leftThighCm} cm</li>
              )}
              {dayMeasurement.rightThighCm != null && (
                <li>R thigh: {dayMeasurement.rightThighCm} cm</li>
              )}
              {dayMeasurement.notes && (
                <li className="col-span-2 text-[var(--muted)]">
                  {dayMeasurement.notes}
                </li>
              )}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Previous days
          </h3>
          <PreviousCheckIn
            previous={previousMeasurement}
            current={dayMeasurement}
            title="Last check-in before this day"
          />
          <PriorWorkouts beforeDateKey={selectedKey} />
        </div>
      </section>

      <Sheet
        open={measureOpen}
        onClose={() => setMeasureOpen(false)}
        title={`Measurements · ${formatDateKey(selectedKey, { month: "short", day: "numeric" })}`}
      >
        <MeasurementForm
          key={dayMeasurement?.id ?? selectedKey}
          dateKey={selectedKey}
          initial={dayMeasurement}
          previous={previousMeasurement}
          onSubmit={saveMeasurement}
        />
      </Sheet>
    </div>
  );
}
