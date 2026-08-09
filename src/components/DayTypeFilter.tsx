"use client";

import type { DayType } from "@/lib/types";
import { DAY_LABELS, DAY_TYPES } from "@/lib/types";

type TrainingDay = Exclude<DayType, "rest">;

type Props = {
  value: TrainingDay | "all";
  onChange: (value: TrainingDay | "all") => void;
  includeAll?: boolean;
};

export function DayTypeFilter({ value, onChange, includeAll = true }: Props) {
  const options: (TrainingDay | "all")[] = includeAll
    ? ["all", ...DAY_TYPES]
    : [...DAY_TYPES];

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt;
        const label = opt === "all" ? "All" : DAY_LABELS[opt];
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`min-h-10 rounded-md px-3.5 text-sm font-medium transition-colors ${
              active
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
