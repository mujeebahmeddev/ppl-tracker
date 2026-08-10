import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  addSetToSessionExercise,
  groupSessionExercises,
  removeSetFromSessionExercise,
  upsertMeasurement,
  getMeasurementForDate,
  getPreviousMeasurement,
  deleteMeasurement,
} from "@/lib/queries";
import { createId } from "@/lib/id";
import type { SessionExercise } from "@/lib/types";

async function resetDb() {
  await Promise.all(db.tables.map((t) => t.clear()));
}

describe("groupSessionExercises", () => {
  it("groups warmups and supersets", () => {
    const items: SessionExercise[] = [
      {
        id: "1",
        sessionId: "s",
        exerciseId: "e1",
        order: 0,
        targetSets: 2,
        targetReps: "10",
        setStyle: "reps",
        isWarmup: true,
        supersetGroup: null,
        notes: "",
      },
      {
        id: "2",
        sessionId: "s",
        exerciseId: "e2",
        order: 1,
        targetSets: 3,
        targetReps: "8",
        setStyle: "reps",
        isWarmup: false,
        supersetGroup: null,
        notes: "",
      },
      {
        id: "3",
        sessionId: "s",
        exerciseId: "e3",
        order: 2,
        targetSets: 3,
        targetReps: "12",
        setStyle: "reps",
        isWarmup: false,
        supersetGroup: "A",
        notes: "",
      },
      {
        id: "4",
        sessionId: "s",
        exerciseId: "e4",
        order: 3,
        targetSets: 3,
        targetReps: "12",
        setStyle: "reps",
        isWarmup: false,
        supersetGroup: "A",
        notes: "",
      },
    ];

    const blocks = groupSessionExercises(items);
    expect(blocks[0]).toMatchObject({ kind: "warmup" });
    expect(blocks[1]).toMatchObject({ kind: "single" });
    expect(blocks[2]).toMatchObject({ kind: "superset", group: "A" });
    if (blocks[2].kind === "superset") {
      expect(blocks[2].items).toHaveLength(2);
    }
  });
});

describe("set add/remove", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("adds sets and renumbers after removal", async () => {
    const seId = createId();
    await db.sessionExercises.add({
      id: seId,
      sessionId: createId(),
      exerciseId: createId(),
      order: 0,
      targetSets: 3,
      targetReps: "8-10",
      setStyle: "reps",
      isWarmup: false,
      supersetGroup: null,
      notes: "",
    });

    await addSetToSessionExercise(seId);
    await addSetToSessionExercise(seId);
    await addSetToSessionExercise(seId);

    let sets = await db.sets
      .where("sessionExerciseId")
      .equals(seId)
      .sortBy("setNumber");
    expect(sets.map((s) => s.setNumber)).toEqual([1, 2, 3]);

    await removeSetFromSessionExercise(sets[1].id);

    sets = await db.sets
      .where("sessionExerciseId")
      .equals(seId)
      .sortBy("setNumber");
    expect(sets).toHaveLength(2);
    expect(sets.map((s) => s.setNumber)).toEqual([1, 2]);
  });
});

describe("measurements", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("upserts one measurement per date and deletes it", async () => {
    const id1 = await upsertMeasurement({
      dateKey: "2026-08-10",
      bodyWeightKg: 80,
      notes: "first",
    });
    const id2 = await upsertMeasurement({
      dateKey: "2026-08-10",
      bodyWeightKg: 79.5,
      waistCm: 84,
      abdomenCm: 90,
      notes: "updated",
    });

    expect(id2).toBe(id1);
    const saved = await getMeasurementForDate("2026-08-10");
    expect(saved?.bodyWeightKg).toBe(79.5);
    expect(saved?.waistCm).toBe(84);
    expect(saved?.abdomenCm).toBe(90);
    expect(await db.measurements.count()).toBe(1);

    await deleteMeasurement(id1);
    expect(await getMeasurementForDate("2026-08-10")).toBeUndefined();
  });

  it("returns the previous check-in before a date", async () => {
    await upsertMeasurement({
      dateKey: "2026-08-08",
      bodyWeightKg: 81,
      abdomenCm: 92,
      notes: "",
    });
    await upsertMeasurement({
      dateKey: "2026-08-10",
      bodyWeightKg: 80,
      abdomenCm: 90,
      notes: "",
    });

    const previous = await getPreviousMeasurement("2026-08-10");
    expect(previous?.dateKey).toBe("2026-08-08");
    expect(previous?.abdomenCm).toBe(92);
    expect(await getPreviousMeasurement("2026-08-08")).toBeUndefined();
  });
});

describe("formatDelta", () => {
  it("formats signed deltas", async () => {
    const { formatDelta } = await import("./queries");
    expect(formatDelta(80, 81)).toBe("-1");
    expect(formatDelta(80.4, 80)).toBe("+0.4");
    expect(formatDelta(80, 80)).toBe("0");
    expect(formatDelta(80, undefined)).toBeNull();
  });
});
