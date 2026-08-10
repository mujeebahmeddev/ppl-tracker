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
import { MeasurementForm } from "@/components/MeasurementForm";
import { PreviousCheckIn } from "@/components/PreviousCheckIn";
import { Sheet } from "@/components/Sheet";
import { formatDateKey, toDateKey } from "@/lib/dates";
import { db } from "@/lib/db";
import {
  deleteMeasurement,
  formatDelta,
  getBodyProgress,
  getPreviousMeasurement,
  upsertMeasurement,
} from "@/lib/queries";
import type { MeasurementInput } from "@/lib/types";

export default function BodyPage() {
  const todayKey = useMemo(() => toDateKey(), []);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const measurements = useLiveQuery(
    () => db.measurements.orderBy("dateKey").reverse().toArray(),
    [],
  );
  const progress = useLiveQuery(() => getBodyProgress(40), []);

  const editing = measurements?.find((m) => m.id === editingId);
  const todayEntry = measurements?.find((m) => m.dateKey === todayKey);
  const formDateKey = editing?.dateKey ?? todayKey;

  const previousForForm = useLiveQuery(
    () => getPreviousMeasurement(formDateKey),
    [formDateKey, sheetOpen],
  );

  const latest = measurements?.[0];
  const previousLatest = useLiveQuery(
    () =>
      latest ? getPreviousMeasurement(latest.dateKey) : Promise.resolve(undefined),
    [latest?.dateKey],
  );

  const weightChart = useMemo(
    () =>
      (progress ?? [])
        .filter((p) => p.bodyWeightKg != null)
        .map((p) => ({
          label: formatDateKey(p.dateKey, { month: "short", day: "numeric" }),
          weight: p.bodyWeightKg,
        })),
    [progress],
  );

  const waistChart = useMemo(
    () =>
      (progress ?? [])
        .filter((p) => p.waistCm != null)
        .map((p) => ({
          label: formatDateKey(p.dateKey, { month: "short", day: "numeric" }),
          waist: p.waistCm,
        })),
    [progress],
  );

  const abdomenChart = useMemo(
    () =>
      (progress ?? [])
        .filter((p) => p.abdomenCm != null)
        .map((p) => ({
          label: formatDateKey(p.dateKey, { month: "short", day: "numeric" }),
          abdomen: p.abdomenCm,
        })),
    [progress],
  );

  async function save(input: MeasurementInput) {
    await upsertMeasurement(input);
    setSheetOpen(false);
    setEditingId(null);
  }

  function openToday() {
    setEditingId(todayEntry?.id ?? null);
    setSheetOpen(true);
  }

  function openEdit(id: string) {
    setEditingId(id);
    setSheetOpen(true);
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            Body
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Weight, abdomen, and check-in notes.
          </p>
        </div>
        <button type="button" onClick={openToday} className="btn-primary px-4">
          {todayEntry ? "Update" : "+ Log"}
        </button>
      </header>

      {latest && (
        <PreviousCheckIn
          previous={previousLatest}
          current={latest}
          title="Vs previous day"
        />
      )}

      {weightChart.length > 0 && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Body weight (kg)
          </h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightChart}>
                <CartesianGrid stroke="#d5d0c4" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={40} domain={["auto", "auto"]} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="weight"
                  name="kg"
                  stroke="#1f6f5b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {waistChart.length > 0 && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Waist (cm)
          </h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={waistChart}>
                <CartesianGrid stroke="#d5d0c4" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={40} domain={["auto", "auto"]} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="waist"
                  name="cm"
                  stroke="#1a1f1c"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {abdomenChart.length > 0 && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Abdomen (cm)
          </h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={abdomenChart}>
                <CartesianGrid stroke="#d5d0c4" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={40} domain={["auto", "auto"]} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="abdomen"
                  name="cm"
                  stroke="#1f6f5b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          History
        </h2>
        {!measurements?.length ? (
          <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
            <p className="font-display text-lg">No measurements yet</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Log today’s weight and tape measurements to start tracking.
            </p>
            <button type="button" onClick={openToday} className="btn-primary mt-4">
              Log today
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
            {measurements.map((m, index) => {
              const prior = measurements[index + 1];
              const weightDelta = formatDelta(m.bodyWeightKg, prior?.bodyWeightKg);
              const abdomenDelta = formatDelta(m.abdomenCm, prior?.abdomenCm);
              return (
                <li
                  key={m.id}
                  className="flex items-center gap-2 px-3 py-3"
                >
                  <button
                    type="button"
                    onClick={() => openEdit(m.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="font-medium">{formatDateKey(m.dateKey)}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {[
                        m.bodyWeightKg != null
                          ? `${m.bodyWeightKg} kg${weightDelta ? ` (${weightDelta})` : ""}`
                          : null,
                        m.abdomenCm != null
                          ? `abd ${m.abdomenCm}${abdomenDelta ? ` (${abdomenDelta})` : ""}`
                          : null,
                        m.waistCm != null ? `waist ${m.waistCm}` : null,
                        m.chestCm != null ? `chest ${m.chestCm}` : null,
                        m.bodyFatPct != null ? `${m.bodyFatPct}% bf` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Tap to edit"}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm("Delete this check-in?")) return;
                      await deleteMeasurement(m.id);
                    }}
                    className="shrink-0 px-2 py-2 text-sm text-[var(--danger)]"
                  >
                    Delete
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Sheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingId(null);
        }}
        title={
          editing
            ? `Edit · ${formatDateKey(editing.dateKey, { month: "short", day: "numeric" })}`
            : "Log today"
        }
      >
        <MeasurementForm
          key={editing?.id ?? "today"}
          dateKey={editing?.dateKey ?? todayKey}
          initial={editing ?? todayEntry}
          previous={previousForForm}
          onSubmit={save}
        />
      </Sheet>
    </div>
  );
}
