"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import { DayTypeFilter } from "@/components/DayTypeFilter";
import { ExerciseForm } from "@/components/ExerciseForm";
import { Sheet } from "@/components/Sheet";
import { db } from "@/lib/db";
import {
  addExercise,
  deleteExercise,
  updateExercise,
  type ExerciseInput,
} from "@/lib/queries";
import type { DayType, Exercise } from "@/lib/types";
import { DAY_LABELS } from "@/lib/types";
import { VideoLink } from "@/components/VideoLink";

export default function LibraryPage() {
  const [filter, setFilter] = useState<Exclude<DayType, "rest"> | "all">("all");
  const [query, setQuery] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);

  const exercises = useLiveQuery(() => db.exercises.orderBy("name").toArray(), []);

  const filtered = useMemo(() => {
    const list = exercises ?? [];
    const seen = new Set<string>();
    return list.filter((e) => {
      if (filter !== "all" && e.dayType !== filter) return false;
      if (seen.has(e.name)) return false;
      seen.add(e.name);
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        e.name.toLowerCase().includes(q) ||
        e.primaryMuscle.toLowerCase().includes(q) ||
        e.equipment.toLowerCase().includes(q)
      );
    });
  }, [exercises, filter, query]);

  function openCreate() {
    setEditing(null);
    setSheetOpen(true);
  }

  function openEdit(exercise: Exercise) {
    setEditing(exercise);
    setSheetOpen(true);
  }

  async function handleSave(input: ExerciseInput) {
    if (editing) {
      await updateExercise(editing.id, input);
    } else {
      await addExercise(input);
    }
    setSheetOpen(false);
    setEditing(null);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this exercise?")) return;
    await deleteExercise(id);
    setSheetOpen(false);
    setEditing(null);
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            Library
          </h1>
          <p className="text-sm text-[var(--muted)]">
            All your PPL exercises in one place.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary px-4">
          + Add
        </button>
      </header>

      <DayTypeFilter value={filter} onChange={setFilter} />

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search name, muscle, equipment…"
        className="field-input"
      />

      {!exercises ? (
        <p className="text-sm text-[var(--muted)]">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] px-4 py-10 text-center">
          <p className="font-display text-lg">No exercises found</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Try another filter or add a new lift.
          </p>
          <button type="button" onClick={openCreate} className="btn-primary mt-4">
            Add exercise
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
          {filtered.map((exercise) => (
            <li key={exercise.id}>
              <div className="flex items-stretch gap-2 px-3 py-2.5 hover:bg-[var(--surface-2)]/50">
                <button
                  type="button"
                  onClick={() => openEdit(exercise)}
                  className="min-w-0 flex-1 flex flex-col gap-0.5 py-1 text-left"
                >
                  <span className="font-medium">{exercise.name}</span>
                  <span className="text-xs text-[var(--muted)]">
                    {DAY_LABELS[exercise.dayType]} · {exercise.primaryMuscle} ·{" "}
                    {exercise.equipment}
                  </span>
                </button>
                <div className="flex shrink-0 flex-col items-end justify-center gap-1">
                  <VideoLink url={exercise.videoUrl} label="Video" />
                  <button
                    type="button"
                    onClick={() => handleDelete(exercise.id)}
                    className="px-2 py-1 text-xs font-medium text-[var(--danger)]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit exercise" : "Add exercise"}
      >
        <ExerciseForm
          key={editing?.id ?? "new"}
          initial={editing ?? undefined}
          onSubmit={handleSave}
          submitLabel={editing ? "Update" : "Add exercise"}
        />
        {editing && (
          <button
            type="button"
            onClick={() => handleDelete(editing.id)}
            className="btn-ghost mt-3 w-full text-[var(--danger)]"
          >
            Delete exercise
          </button>
        )}
      </Sheet>
    </div>
  );
}
