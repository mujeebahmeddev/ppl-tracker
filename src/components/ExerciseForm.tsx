"use client";

import { useState } from "react";
import type { DayType, Exercise } from "@/lib/types";
import { DAY_LABELS, DAY_TYPES } from "@/lib/types";
import type { ExerciseInput } from "@/lib/queries";
import { formVideoUrl } from "@/lib/video";

type Props = {
  initial?: Partial<Exercise>;
  onSubmit: (input: ExerciseInput) => Promise<void> | void;
  submitLabel?: string;
};

export function ExerciseForm({
  initial,
  onSubmit,
  submitLabel = "Save",
}: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [dayType, setDayType] = useState<Exclude<DayType, "rest">>(
    initial?.dayType ?? "push",
  );
  const [primaryMuscle, setPrimaryMuscle] = useState(
    initial?.primaryMuscle ?? "",
  );
  const [equipment, setEquipment] = useState(initial?.equipment ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [videoUrl, setVideoUrl] = useState(
    initial?.videoUrl ??
      (initial?.name ? formVideoUrl(initial.name) : ""),
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        dayType,
        primaryMuscle: primaryMuscle.trim() || "General",
        equipment: equipment.trim() || "Other",
        notes: notes.trim(),
        videoUrl: videoUrl.trim() || formVideoUrl(name.trim()),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Name">
        <input
          required
          autoFocus
          value={name}
          onChange={(e) => {
            const next = e.target.value;
            setName(next);
            if (
              !videoUrl ||
              videoUrl === formVideoUrl(initial?.name ?? "") ||
              videoUrl.startsWith("https://www.youtube.com/results?")
            ) {
              if (next.trim()) setVideoUrl(formVideoUrl(next.trim()));
            }
          }}
          className="field-input"
          placeholder="e.g. Bench Press"
        />
      </Field>

      <Field label="Day">
        <div className="flex gap-2">
          {DAY_TYPES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDayType(d)}
              className={`min-h-10 flex-1 rounded-md text-sm font-medium ${
                dayType === d
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "bg-[var(--surface-2)] text-[var(--muted)]"
              }`}
            >
              {DAY_LABELS[d]}
            </button>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Muscle">
          <input
            value={primaryMuscle}
            onChange={(e) => setPrimaryMuscle(e.target.value)}
            className="field-input"
            placeholder="Chest"
          />
        </Field>
        <Field label="Equipment">
          <input
            value={equipment}
            onChange={(e) => setEquipment(e.target.value)}
            className="field-input"
            placeholder="Barbell"
          />
        </Field>
      </div>

      <Field label="Video link">
        <input
          type="url"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          className="field-input"
          placeholder="https://youtube.com/..."
          inputMode="url"
        />
        <span className="mt-1 block text-xs text-[var(--muted)]">
          YouTube video or search link for form demos.
        </span>
      </Field>

      <Field label="Notes">
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="field-input min-h-20 resize-y"
          placeholder="Form cues, optional"
          rows={3}
        />
      </Field>

      <button
        type="submit"
        disabled={saving || !name.trim()}
        className="btn-primary w-full"
      >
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
