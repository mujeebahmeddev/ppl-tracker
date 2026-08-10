"use client";

import { useState } from "react";
import type { BodyMeasurement, MeasurementInput } from "@/lib/types";

type Props = {
  dateKey: string;
  initial?: Partial<BodyMeasurement>;
  onSubmit: (input: MeasurementInput) => Promise<void> | void;
  submitLabel?: string;
};

function numOrEmpty(value?: number): string {
  return value != null && !Number.isNaN(value) ? String(value) : "";
}

function parseOptional(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

export function MeasurementForm({
  dateKey,
  initial,
  onSubmit,
  submitLabel = "Save measurements",
}: Props) {
  const [bodyWeightKg, setBodyWeightKg] = useState(
    numOrEmpty(initial?.bodyWeightKg),
  );
  const [bodyFatPct, setBodyFatPct] = useState(numOrEmpty(initial?.bodyFatPct));
  const [chestCm, setChestCm] = useState(numOrEmpty(initial?.chestCm));
  const [waistCm, setWaistCm] = useState(numOrEmpty(initial?.waistCm));
  const [hipsCm, setHipsCm] = useState(numOrEmpty(initial?.hipsCm));
  const [leftArmCm, setLeftArmCm] = useState(numOrEmpty(initial?.leftArmCm));
  const [rightArmCm, setRightArmCm] = useState(numOrEmpty(initial?.rightArmCm));
  const [leftThighCm, setLeftThighCm] = useState(
    numOrEmpty(initial?.leftThighCm),
  );
  const [rightThighCm, setRightThighCm] = useState(
    numOrEmpty(initial?.rightThighCm),
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        dateKey,
        bodyWeightKg: parseOptional(bodyWeightKg),
        bodyFatPct: parseOptional(bodyFatPct),
        chestCm: parseOptional(chestCm),
        waistCm: parseOptional(waistCm),
        hipsCm: parseOptional(hipsCm),
        leftArmCm: parseOptional(leftArmCm),
        rightArmCm: parseOptional(rightArmCm),
        leftThighCm: parseOptional(leftThighCm),
        rightThighCm: parseOptional(rightThighCm),
        notes: notes.trim(),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Body weight (kg)">
          <input
            inputMode="decimal"
            value={bodyWeightKg}
            onChange={(e) => setBodyWeightKg(e.target.value)}
            className="field-input"
            placeholder="78.5"
          />
        </Field>
        <Field label="Body fat %">
          <input
            inputMode="decimal"
            value={bodyFatPct}
            onChange={(e) => setBodyFatPct(e.target.value)}
            className="field-input"
            placeholder="15"
          />
        </Field>
      </div>

      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
        Circumference (cm)
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Chest">
          <input
            inputMode="decimal"
            value={chestCm}
            onChange={(e) => setChestCm(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field label="Waist">
          <input
            inputMode="decimal"
            value={waistCm}
            onChange={(e) => setWaistCm(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field label="Hips">
          <input
            inputMode="decimal"
            value={hipsCm}
            onChange={(e) => setHipsCm(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field label="Left arm">
          <input
            inputMode="decimal"
            value={leftArmCm}
            onChange={(e) => setLeftArmCm(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field label="Right arm">
          <input
            inputMode="decimal"
            value={rightArmCm}
            onChange={(e) => setRightArmCm(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field label="Left thigh">
          <input
            inputMode="decimal"
            value={leftThighCm}
            onChange={(e) => setLeftThighCm(e.target.value)}
            className="field-input"
          />
        </Field>
        <Field label="Right thigh">
          <input
            inputMode="decimal"
            value={rightThighCm}
            onChange={(e) => setRightThighCm(e.target.value)}
            className="field-input"
          />
        </Field>
      </div>

      <Field label="Notes">
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="field-input min-h-20 resize-y"
          rows={3}
          placeholder="How you feel, sleep, diet notes…"
        />
      </Field>

      <button type="submit" disabled={saving} className="btn-primary w-full">
        {saving ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}
