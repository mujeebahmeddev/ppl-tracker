import { db } from "./db";
import { createId } from "./id";
import type { DayType, Exercise, SetStyle, Weekday } from "./types";
import { formVideoUrl } from "./video";

type SeedExercise = Omit<Exercise, "id" | "createdAt" | "videoUrl">;

/** Library built around the trainer program (cables → dumbbell swaps). */
const SEED_EXERCISES: SeedExercise[] = [
  // Shared / push
  {
    name: "Internal / External Rotation",
    dayType: "push",
    primaryMuscle: "Shoulders",
    equipment: "Dumbbells / Band",
    notes: "Warm-up. Light controlled rotations each side.",
  },
  {
    name: "Push-Up",
    dayType: "push",
    primaryMuscle: "Chest",
    equipment: "Bodyweight",
    notes: "Warm-up or finisher. Full ROM.",
  },
  {
    name: "Flat DB Bench Press",
    dayType: "push",
    primaryMuscle: "Chest",
    equipment: "Dumbbells",
    notes: "Retract scapula; controlled descent.",
  },
  {
    name: "Incline DB Press",
    dayType: "push",
    primaryMuscle: "Chest",
    equipment: "Dumbbells",
    notes: "30–45° bench.",
  },
  {
    name: "Pec Deck Fly",
    dayType: "push",
    primaryMuscle: "Chest",
    equipment: "Machine",
    notes: "Soft elbows; squeeze at midline. Swap to DB Fly if no pec deck.",
  },
  {
    name: "DB Fly",
    dayType: "push",
    primaryMuscle: "Chest",
    equipment: "Dumbbells",
    notes: "Dumbbell alternative to pec deck / cable fly.",
  },
  {
    name: "Seated DB Shoulder Press",
    dayType: "push",
    primaryMuscle: "Shoulders",
    equipment: "Dumbbells",
    notes: "Replaces machine shoulder press.",
  },
  {
    name: "Neutral Grip DB Shoulder Press",
    dayType: "push",
    primaryMuscle: "Shoulders",
    equipment: "Dumbbells",
    notes: "Palms facing in; machine replacement.",
  },
  {
    name: "Decline DB Press",
    dayType: "push",
    primaryMuscle: "Chest",
    equipment: "Dumbbells",
    notes: "DB swap for decline cable press.",
  },
  {
    name: "DB Cross-Body Tricep Extension",
    dayType: "push",
    primaryMuscle: "Triceps",
    equipment: "Dumbbells",
    notes: "DB swap for cable cross-body tricep extension.",
  },
  {
    name: "DB Lateral Raise",
    dayType: "push",
    primaryMuscle: "Shoulders",
    equipment: "Dumbbells",
    notes: "DB swap for cable lateral raise. Lead with elbows.",
  },
  {
    name: "DB Overhead Tricep Extension",
    dayType: "push",
    primaryMuscle: "Triceps",
    equipment: "Dumbbells",
    notes: "DB swap for cable cross-body / overhead extension.",
  },
  {
    name: "Single-Arm DB Kickback",
    dayType: "push",
    primaryMuscle: "Triceps",
    equipment: "Dumbbells",
    notes: "DB swap for single-arm cable tricep extension.",
  },
  {
    name: "Single-Arm DB Overhead Extension",
    dayType: "push",
    primaryMuscle: "Triceps",
    equipment: "Dumbbells",
    notes: "DB swap for single-arm cable overhead extension.",
  },

  // Pull
  {
    name: "Lat Pulldown",
    dayType: "pull",
    primaryMuscle: "Lats",
    equipment: "Machine",
    notes: "Warm-up or working sets. Pull elbows down.",
  },
  {
    name: "Neutral Grip Lat Pulldown",
    dayType: "pull",
    primaryMuscle: "Lats",
    equipment: "Machine",
    notes: "Neutral handles if available.",
  },
  {
    name: "Chest Supported DB Row",
    dayType: "pull",
    primaryMuscle: "Back",
    equipment: "Dumbbells",
    notes: "Replaces machine / T-bar row.",
  },
  {
    name: "Chest Supported Wide DB Row",
    dayType: "pull",
    primaryMuscle: "Back",
    equipment: "Dumbbells",
    notes: "Wide elbows; replaces wide supported row.",
  },
  {
    name: "DB Pullover",
    dayType: "pull",
    primaryMuscle: "Lats",
    equipment: "Dumbbells",
    notes: "DB swap for straight-arm cable pulldown.",
  },
  {
    name: "DB Reverse Fly",
    dayType: "pull",
    primaryMuscle: "Rear Delts",
    equipment: "Dumbbells",
    notes: "DB swap for reverse pec deck / cable reverse fly.",
  },
  {
    name: "DB Curl",
    dayType: "pull",
    primaryMuscle: "Biceps",
    equipment: "Dumbbells",
    notes: "Strict curls; control the eccentric.",
  },
  {
    name: "Incline DB Spider Curl",
    dayType: "pull",
    primaryMuscle: "Biceps",
    equipment: "Dumbbells",
    notes: "Replaces preacher curl. Chest on incline bench.",
  },
  {
    name: "Incline DB Curl",
    dayType: "pull",
    primaryMuscle: "Biceps",
    equipment: "Dumbbells",
    notes: "Long head stretch on incline.",
  },
  {
    name: "Hammer Curl",
    dayType: "pull",
    primaryMuscle: "Biceps",
    equipment: "Dumbbells",
    notes: "Neutral grip.",
  },
  {
    name: "Farmer Walk",
    dayType: "pull",
    primaryMuscle: "Grip / Core",
    equipment: "Dumbbells",
    notes: "Timed carry. 30–90 sec per set.",
  },
  {
    name: "Single-Arm DB Row",
    dayType: "pull",
    primaryMuscle: "Back",
    equipment: "Dumbbells",
    notes: "DB swap for single-arm cable row.",
  },
  {
    name: "DB Romanian Deadlift (Light)",
    dayType: "pull",
    primaryMuscle: "Hamstrings",
    equipment: "Dumbbells",
    notes: "Light hinge; replaces hyperextension on Pull 2.",
  },
  {
    name: "DB Shrugs",
    dayType: "pull",
    primaryMuscle: "Traps",
    equipment: "Dumbbells",
    notes: "DB swap for cable shrugs.",
  },

  // Legs
  {
    name: "Bodyweight Squat",
    dayType: "legs",
    primaryMuscle: "Quads",
    equipment: "Bodyweight",
    notes: "Warm-up. Slow tempo.",
  },
  {
    name: "Leg Swings",
    dayType: "legs",
    primaryMuscle: "Hips",
    equipment: "Bodyweight",
    notes: "Warm-up. ~15 sec each side.",
  },
  {
    name: "Goblet Squat",
    dayType: "legs",
    primaryMuscle: "Quads",
    equipment: "Dumbbells",
    notes: "Replaces hack squat.",
  },
  {
    name: "DB Goblet Squat (Heavy)",
    dayType: "legs",
    primaryMuscle: "Quads",
    equipment: "Dumbbells",
    notes: "Heavy goblet; replaces leg press.",
  },
  {
    name: "DB Walking Lunges",
    dayType: "legs",
    primaryMuscle: "Quads",
    equipment: "Dumbbells",
    notes: "Count reps per leg.",
  },
  {
    name: "Seated / Prone Leg Curl",
    dayType: "legs",
    primaryMuscle: "Hamstrings",
    equipment: "Machine",
    notes: "Use seated or prone based on gym.",
  },
  {
    name: "Leg Curl",
    dayType: "legs",
    primaryMuscle: "Hamstrings",
    equipment: "Machine",
    notes: "Legs 2 working sets.",
  },
  {
    name: "Leg Extension",
    dayType: "legs",
    primaryMuscle: "Quads",
    equipment: "Machine",
    notes: "Squeeze at lockout.",
  },
  {
    name: "DB Romanian Deadlift",
    dayType: "legs",
    primaryMuscle: "Hamstrings",
    equipment: "Dumbbells",
    notes: "Stiff-leg style hinge; soft knees.",
  },
  {
    name: "Romanian Deadlift",
    dayType: "legs",
    primaryMuscle: "Hamstrings",
    equipment: "Barbell / Dumbbells",
    notes: "Primary hinge on Legs 2.",
  },
  {
    name: "Standing DB Calf Raise",
    dayType: "legs",
    primaryMuscle: "Calves",
    equipment: "Dumbbells",
    notes: "Full stretch at bottom.",
  },
  {
    name: "Seated DB Calf Raise",
    dayType: "legs",
    primaryMuscle: "Calves",
    equipment: "Dumbbells",
    notes: "DB on knees; replaces seated calf machine.",
  },
  {
    name: "Tibialis Raise",
    dayType: "legs",
    primaryMuscle: "Tibialis",
    equipment: "Bodyweight / Light DB",
    notes: "Heel walk or wall tib raises.",
  },
  {
    name: "DB Hip Thrust",
    dayType: "legs",
    primaryMuscle: "Glutes",
    equipment: "Dumbbells",
    notes: "Pause and squeeze at top.",
  },
  {
    name: "Bulgarian Split Squat",
    dayType: "legs",
    primaryMuscle: "Quads",
    equipment: "Dumbbells",
    notes: "Rear foot elevated.",
  },
  {
    name: "Side-Lying DB Hip Abduction",
    dayType: "legs",
    primaryMuscle: "Glutes",
    equipment: "Dumbbells",
    notes: "DB swap for cable / abductor machine.",
  },
  {
    name: "Side-Lying Hip Adduction",
    dayType: "legs",
    primaryMuscle: "Adductors",
    equipment: "Bodyweight / Light DB",
    notes: "DB/BW swap for cable / adductor machine.",
  },
];

type PlanItem = {
  name: string;
  targetSets: number;
  targetReps: string;
  setStyle?: SetStyle;
  isWarmup?: boolean;
  /** Same letter groups a superset. */
  supersetGroup?: string;
  notes?: string;
};

type TemplateSeed = {
  name: string;
  dayType: DayType;
  weekday: Weekday;
  sortOrder: number;
  exercises: PlanItem[];
};

const SEED_TEMPLATES: TemplateSeed[] = [
  {
    name: "Push (1)",
    dayType: "push",
    weekday: "monday",
    sortOrder: 1,
    exercises: [
      {
        name: "Internal / External Rotation",
        targetSets: 2,
        targetReps: "10-15",
        isWarmup: true,
      },
      {
        name: "Push-Up",
        targetSets: 1,
        targetReps: "15-20",
        isWarmup: true,
      },
      { name: "Flat DB Bench Press", targetSets: 3, targetReps: "8-10" },
      { name: "Incline DB Press", targetSets: 3, targetReps: "8-12" },
      {
        name: "Pec Deck Fly",
        targetSets: 3,
        targetReps: "12-15",
        notes: "Or DB Fly if no pec deck.",
      },
      { name: "Seated DB Shoulder Press", targetSets: 3, targetReps: "10-12" },
      {
        name: "DB Cross-Body Tricep Extension",
        targetSets: 3,
        targetReps: "8-10",
        notes: "Cable → DB.",
      },
      {
        name: "DB Lateral Raise",
        targetSets: 3,
        targetReps: "12-15",
        supersetGroup: "A",
        notes: "Superset A · Cable → DB.",
      },
      {
        name: "DB Overhead Tricep Extension",
        targetSets: 3,
        targetReps: "10-12",
        supersetGroup: "A",
        notes: "Superset A · Cable → DB.",
      },
    ],
  },
  {
    name: "Pull (1)",
    dayType: "pull",
    weekday: "tuesday",
    sortOrder: 2,
    exercises: [
      {
        name: "Lat Pulldown",
        targetSets: 2,
        targetReps: "8-12",
        isWarmup: true,
      },
      { name: "Chest Supported DB Row", targetSets: 3, targetReps: "10-12" },
      { name: "Lat Pulldown", targetSets: 3, targetReps: "8-10" },
      {
        name: "DB Pullover",
        targetSets: 3,
        targetReps: "12-15",
        supersetGroup: "A",
        notes: "Superset A · Cable pulldown → DB pullover.",
      },
      {
        name: "DB Reverse Fly",
        targetSets: 3,
        targetReps: "12-15",
        supersetGroup: "A",
        notes: "Superset A · Reverse pec deck → DB.",
      },
      { name: "DB Curl", targetSets: 3, targetReps: "6-10" },
      {
        name: "Incline DB Spider Curl",
        targetSets: 3,
        targetReps: "8-12",
        notes: "Replaces preacher curl.",
      },
      {
        name: "Farmer Walk",
        targetSets: 3,
        targetReps: "30-90 sec",
        setStyle: "timed",
      },
    ],
  },
  {
    name: "Legs (1)",
    dayType: "legs",
    weekday: "wednesday",
    sortOrder: 3,
    exercises: [
      {
        name: "Bodyweight Squat",
        targetSets: 2,
        targetReps: "10 slow",
        isWarmup: true,
      },
      {
        name: "Leg Swings",
        targetSets: 2,
        targetReps: "15 sec each",
        setStyle: "timed",
        isWarmup: true,
      },
      {
        name: "Goblet Squat",
        targetSets: 3,
        targetReps: "8-10",
        notes: "Replaces hack squat.",
      },
      { name: "DB Walking Lunges", targetSets: 3, targetReps: "10-12" },
      { name: "Seated / Prone Leg Curl", targetSets: 3, targetReps: "8-10" },
      {
        name: "Leg Extension",
        targetSets: 3,
        targetReps: "12-15",
        supersetGroup: "A",
        notes: "Superset A",
      },
      {
        name: "DB Romanian Deadlift",
        targetSets: 3,
        targetReps: "12-15",
        supersetGroup: "A",
        notes: "Superset A · Stiff-leg style.",
      },
      {
        name: "Standing DB Calf Raise",
        targetSets: 3,
        targetReps: "12-15",
        supersetGroup: "B",
        notes: "Superset B",
      },
      {
        name: "Tibialis Raise",
        targetSets: 3,
        targetReps: "12-15",
        supersetGroup: "B",
        notes: "Superset B",
      },
    ],
  },
  {
    name: "Push (2)",
    dayType: "push",
    weekday: "thursday",
    sortOrder: 4,
    exercises: [
      {
        name: "Internal / External Rotation",
        targetSets: 2,
        targetReps: "10-15",
        isWarmup: true,
      },
      {
        name: "Push-Up",
        targetSets: 1,
        targetReps: "10-15",
        isWarmup: true,
      },
      {
        name: "Flat DB Bench Press",
        targetSets: 3,
        targetReps: "6-8",
        notes: "Replaces machine chest press.",
      },
      {
        name: "Neutral Grip DB Shoulder Press",
        targetSets: 3,
        targetReps: "8-10",
        notes: "Replaces machine press.",
      },
      {
        name: "Decline DB Press",
        targetSets: 3,
        targetReps: "8-10",
        notes: "Cable → DB.",
      },
      {
        name: "Incline DB Press",
        targetSets: 3,
        targetReps: "12-15",
        notes: "Replaces incline machine press.",
      },
      {
        name: "DB Lateral Raise",
        targetSets: 3,
        targetReps: "12-15",
        supersetGroup: "A",
        notes: "Superset A · Cable → DB.",
      },
      {
        name: "Single-Arm DB Kickback",
        targetSets: 3,
        targetReps: "10-12",
        supersetGroup: "A",
        notes: "Superset A · Cable → DB.",
      },
      {
        name: "Single-Arm DB Overhead Extension",
        targetSets: 3,
        targetReps: "8-10",
        notes: "Cable → DB.",
      },
      {
        name: "Push-Up",
        targetSets: 2,
        targetReps: "AMRAP",
        setStyle: "amrap",
        notes: "Finisher.",
      },
    ],
  },
  {
    name: "Pull (2)",
    dayType: "pull",
    weekday: "friday",
    sortOrder: 5,
    exercises: [
      {
        name: "Lat Pulldown",
        targetSets: 2,
        targetReps: "5-6",
        isWarmup: true,
      },
      { name: "Neutral Grip Lat Pulldown", targetSets: 3, targetReps: "10-12" },
      {
        name: "Chest Supported Wide DB Row",
        targetSets: 3,
        targetReps: "6-10",
        notes: "Replaces wide supported row.",
      },
      {
        name: "Single-Arm DB Row",
        targetSets: 3,
        targetReps: "12-15",
        notes: "Cable → DB.",
      },
      {
        name: "DB Romanian Deadlift (Light)",
        targetSets: 3,
        targetReps: "8-12",
        supersetGroup: "A",
        notes: "Superset A · Replaces hyperextension.",
      },
      {
        name: "DB Shrugs",
        targetSets: 3,
        targetReps: "8-10",
        supersetGroup: "A",
        notes: "Superset A · Cable → DB.",
      },
      {
        name: "DB Reverse Fly",
        targetSets: 3,
        targetReps: "12-15",
        notes: "Cable reverse fly → DB.",
      },
      { name: "Incline DB Curl", targetSets: 3, targetReps: "8-10" },
      { name: "Hammer Curl", targetSets: 3, targetReps: "10-12" },
    ],
  },
  {
    name: "Legs (2)",
    dayType: "legs",
    weekday: "saturday",
    sortOrder: 6,
    exercises: [
      {
        name: "Bodyweight Squat",
        targetSets: 2,
        targetReps: "10",
        isWarmup: true,
      },
      {
        name: "Leg Swings",
        targetSets: 2,
        targetReps: "15 sec each",
        setStyle: "timed",
        isWarmup: true,
      },
      { name: "Romanian Deadlift", targetSets: 3, targetReps: "6-8" },
      {
        name: "DB Goblet Squat (Heavy)",
        targetSets: 3,
        targetReps: "6-10",
        notes: "Replaces leg press.",
      },
      { name: "DB Hip Thrust", targetSets: 3, targetReps: "8-10" },
      { name: "Leg Curl", targetSets: 4, targetReps: "8-12" },
      { name: "Bulgarian Split Squat", targetSets: 3, targetReps: "12-15" },
      {
        name: "Side-Lying DB Hip Abduction",
        targetSets: 3,
        targetReps: "10-12",
        supersetGroup: "A",
        notes: "Superset A · Cable/machine → DB.",
      },
      {
        name: "Side-Lying Hip Adduction",
        targetSets: 3,
        targetReps: "10-12",
        supersetGroup: "A",
        notes: "Superset A · Cable/machine → BW/DB.",
      },
      {
        name: "Seated DB Calf Raise",
        targetSets: 3,
        targetReps: "10-12",
        notes: "Replaces seated calf machine.",
      },
      { name: "Standing DB Calf Raise", targetSets: 3, targetReps: "12-15" },
    ],
  },
  {
    name: "Rest",
    dayType: "rest",
    weekday: "sunday",
    sortOrder: 7,
    exercises: [],
  },
];

const SEED_FLAG = "ppl-tracker-seeded-v5";

/** Prevents React Strict Mode from double-seeding the database. */
let seedPromise: Promise<void> | null = null;

async function clearAllTables(): Promise<void> {
  await db.sets.clear();
  await db.sessionExercises.clear();
  await db.sessions.clear();
  await db.templateExercises.clear();
  await db.templates.clear();
  await db.exercises.clear();
  await db.measurements.clear();
}

async function runSeed(): Promise<void> {
  const now = Date.now();
  const exercises: Exercise[] = SEED_EXERCISES.map((e) => ({
    ...e,
    videoUrl: formVideoUrl(e.name),
    id: createId(),
    createdAt: now,
  }));

  await db.transaction(
    "rw",
    db.exercises,
    db.templates,
    db.templateExercises,
    async () => {
      await db.exercises.bulkAdd(exercises);
      const byName = new Map(exercises.map((e) => [e.name, e]));

      for (const tpl of SEED_TEMPLATES) {
        const templateId = createId();
        await db.templates.add({
          id: templateId,
          name: tpl.name,
          dayType: tpl.dayType,
          weekday: tpl.weekday,
          sortOrder: tpl.sortOrder,
          createdAt: now,
        });

        let order = 0;
        for (const item of tpl.exercises) {
          const exercise = byName.get(item.name);
          if (!exercise) {
            console.warn(`Seed missing exercise: ${item.name}`);
            continue;
          }
          await db.templateExercises.add({
            id: createId(),
            templateId,
            exerciseId: exercise.id,
            order: order++,
            targetSets: item.targetSets,
            targetReps: item.targetReps,
            setStyle: item.setStyle ?? "reps",
            isWarmup: item.isWarmup ?? false,
            supersetGroup: item.supersetGroup ?? null,
            notes: item.notes ?? "",
          });
        }
      }
    },
  );

  localStorage.setItem(SEED_FLAG, "1");
}

export async function ensureSeeded(): Promise<void> {
  if (typeof window === "undefined") return;

  if (!seedPromise) {
    seedPromise = (async () => {
      const flagged = localStorage.getItem(SEED_FLAG) === "1";
      const exerciseCount = await db.exercises.count();
      const templateCount = await db.templates.count();

      // Healthy install with video links present
      if (flagged && exerciseCount > 0 && templateCount === SEED_TEMPLATES.length) {
        const sample = await db.exercises.toCollection().first();
        const all = await db.exercises.toArray();
        const names = all.map((e) => e.name);
        const hasDupes = names.length !== new Set(names).size;
        const missingVideo = !sample?.videoUrl;
        if (!hasDupes && !missingVideo) return;
      }

      // Wipe and reseed whenever incomplete, duplicated, or unflagged
      await clearAllTables();
      await runSeed();
    })().finally(() => {
      // Keep resolved promise so remounts reuse the same result
    });
  }

  await seedPromise;
}

export function cableSwapSummary(): { from: string; to: string }[] {
  return [
    { from: "Cable Cross Body Tricep Extension", to: "DB Cross-Body Tricep Extension" },
    { from: "Cable Lateral Raise", to: "DB Lateral Raise" },
    { from: "Cable Cross Body Overhead Extension", to: "DB Overhead Tricep Extension" },
    { from: "Straight Arm Cable Pulldown", to: "DB Pullover" },
    { from: "Reverse Pec Deck / Cable Reverse Fly", to: "DB Reverse Fly" },
    { from: "Decline Cable Press", to: "Decline DB Press" },
    { from: "Single Arm Cable Tricep Extension", to: "Single-Arm DB Kickback" },
    { from: "Single Arm Cable Overhead Extension", to: "Single-Arm DB Overhead Extension" },
    { from: "Single Arm Cable Row", to: "Single-Arm DB Row" },
    { from: "Cable Shrugs", to: "DB Shrugs" },
    { from: "Cable Hip Abduction", to: "Side-Lying DB Hip Abduction" },
    { from: "Cable Hip Adduction", to: "Side-Lying Hip Adduction" },
  ];
}
