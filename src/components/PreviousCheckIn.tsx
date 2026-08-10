"use client";

import { formatDateKey } from "@/lib/dates";
import { formatDelta } from "@/lib/queries";
import type { BodyMeasurement } from "@/lib/types";

type Props = {
  previous?: BodyMeasurement | null;
  /** Values being edited / viewed, for live deltas. */
  current?: Partial<BodyMeasurement> | null;
  title?: string;
};

const FIELDS: {
  key: keyof BodyMeasurement;
  label: string;
  unit: string;
}[] = [
  { key: "bodyWeightKg", label: "Weight", unit: "kg" },
  { key: "bodyFatPct", label: "BF%", unit: "%" },
  { key: "chestCm", label: "Chest", unit: "cm" },
  { key: "waistCm", label: "Waist", unit: "cm" },
  { key: "abdomenCm", label: "Abdomen", unit: "cm" },
  { key: "hipsCm", label: "Hips", unit: "cm" },
];

export function PreviousCheckIn({
  previous,
  current,
  title = "Previous check-in",
}: Props) {
  if (!previous) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--line)] px-3 py-3 text-sm text-[var(--muted)]">
        No earlier check-in to compare yet.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)]/60 px-3 py-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
        {title}
      </p>
      <p className="mt-0.5 text-sm font-medium">
        {formatDateKey(previous.dateKey)}
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        {FIELDS.map(({ key, label, unit }) => {
          const prevVal = previous[key];
          if (typeof prevVal !== "number") return null;
          const curVal = current?.[key];
          const delta =
            typeof curVal === "number"
              ? formatDelta(curVal, prevVal)
              : null;
          return (
            <li key={key} className="flex justify-between gap-2">
              <span className="text-[var(--muted)]">{label}</span>
              <span>
                {prevVal} {unit}
                {delta != null && (
                  <span
                    className={`ml-1 text-xs ${
                      delta.startsWith("+")
                        ? "text-[var(--danger)]"
                        : delta === "0"
                          ? "text-[var(--muted)]"
                          : "text-[var(--accent)]"
                    }`}
                  >
                    ({delta})
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {previous.notes ? (
        <p className="mt-2 text-xs text-[var(--muted)]">{previous.notes}</p>
      ) : null}
    </div>
  );
}
