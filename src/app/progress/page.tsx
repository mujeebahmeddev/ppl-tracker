"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DayTypeFilter } from "@/components/DayTypeFilter";
import { db } from "@/lib/db";
import { getExerciseProgress } from "@/lib/queries";
import type { DayType } from "@/lib/types";
import { DAY_LABELS } from "@/lib/types";

export default function ProgressPage() {
  const [filter, setFilter] = useState<Exclude<DayType, "rest"> | "all">("all");
  const [exerciseId, setExerciseId] = useState<string>("");

  const exercises = useLiveQuery(() => db.exercises.orderBy("name").toArray(), []);

  const filtered = useMemo(() => {
    const list = exercises ?? [];
    const seen = new Set<string>();
    return list.filter((e) => {
      if (filter !== "all" && e.dayType !== filter) return false;
      if (seen.has(e.name)) return false;
      seen.add(e.name);
      return true;
    });
  }, [exercises, filter]);

  const selectedId = useMemo(() => {
    if (exerciseId && filtered.some((e) => e.id === exerciseId)) {
      return exerciseId;
    }
    return filtered[0]?.id ?? "";
  }, [exerciseId, filtered]);

  const progress = useLiveQuery(
    () => (selectedId ? getExerciseProgress(selectedId) : Promise.resolve([])),
    [selectedId],
  );

  const chartData = useMemo(
    () =>
      (progress ?? []).map((p) => ({
        ...p,
        label: new Date(p.date).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
      })),
    [progress],
  );

  const selected = filtered.find((e) => e.id === selectedId);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Progress
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Best weight and volume over recent lift sessions.
        </p>
      </header>

      <DayTypeFilter value={filter} onChange={setFilter} />

      {!filtered.length ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
          <p className="font-display text-lg">No exercises</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Add lifts in the library first.
          </p>
        </div>
      ) : (
        <>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              Exercise
            </span>
            <select
              value={selectedId}
              onChange={(e) => setExerciseId(e.target.value)}
              className="field-input"
            >
              {filtered.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({DAY_LABELS[e.dayType]})
                </option>
              ))}
            </select>
          </label>

          {selected && (
            <p className="text-sm text-[var(--muted)]">
              {selected.primaryMuscle} · {selected.equipment}
            </p>
          )}

          {!progress ? (
            <p className="text-sm text-[var(--muted)]">Loading…</p>
          ) : chartData.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
              <p className="font-display text-lg">No history yet</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Complete workouts that include this exercise to see trends.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Best weight (kg)
                </h2>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid stroke="#d5d0c4" strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} width={36} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="bestWeight"
                        name="Best kg"
                        stroke="#1f6f5b"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Session volume (kg × reps)
                </h2>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid stroke="#d5d0c4" strokeDasharray="3 3" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} width={40} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="volume"
                        name="Volume"
                        stroke="#1a1f1c"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
                {[...chartData].reverse().map((p) => (
                  <li
                    key={p.date}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <span>{p.label}</span>
                    <span className="text-[var(--muted)]">
                      {p.bestWeight} kg · vol {Math.round(p.volume)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
