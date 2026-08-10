export type DayType = "push" | "pull" | "legs" | "rest";

export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

/** How a set is logged in the UI. */
export type SetStyle = "reps" | "amrap" | "timed";

export interface Exercise {
  id: string;
  name: string;
  dayType: Exclude<DayType, "rest">;
  primaryMuscle: string;
  equipment: string;
  notes: string;
  /** YouTube or other form-demo URL. */
  videoUrl: string;
  createdAt: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  dayType: DayType;
  weekday: Weekday;
  /** Display order on Today (1–7). */
  sortOrder: number;
  createdAt: number;
}

export interface TemplateExercise {
  id: string;
  templateId: string;
  exerciseId: string;
  order: number;
  targetSets: number;
  /** e.g. "8-10", "AMRAP", "30-90 sec" */
  targetReps: string;
  setStyle: SetStyle;
  isWarmup: boolean;
  /** Same letter = performed as a superset (A, B, …). */
  supersetGroup: string | null;
  notes: string;
}

export interface WorkoutSession {
  id: string;
  dayType: DayType;
  templateId?: string;
  startedAt: number;
  completedAt?: number;
  /** YYYY-MM-DD for calendar grouping. */
  dateKey: string;
  /** Optional session bodyweight (kg). */
  bodyWeightKg?: number;
  /** RPE 1–10. */
  perceivedEffort?: number;
  /** Free-form session notes. */
  sessionNotes?: string;
}

export interface SessionExercise {
  id: string;
  sessionId: string;
  exerciseId: string;
  order: number;
  targetSets: number;
  targetReps: string;
  setStyle: SetStyle;
  isWarmup: boolean;
  supersetGroup: string | null;
  notes: string;
}

export interface SetLog {
  id: string;
  sessionExerciseId: string;
  setNumber: number;
  reps: number;
  weight: number;
  /** For timed work (farmer walk, swings, etc.). */
  durationSec: number;
  completed: boolean;
}

/** Full body check-in for a calendar day. */
export interface BodyMeasurement {
  id: string;
  /** YYYY-MM-DD */
  dateKey: string;
  bodyWeightKg?: number;
  bodyFatPct?: number;
  chestCm?: number;
  waistCm?: number;
  /** Navel / abdomen circumference. */
  abdomenCm?: number;
  hipsCm?: number;
  leftArmCm?: number;
  rightArmCm?: number;
  leftThighCm?: number;
  rightThighCm?: number;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export type MeasurementInput = Omit<
  BodyMeasurement,
  "id" | "createdAt" | "updatedAt"
>;

export const DAY_TYPES: Exclude<DayType, "rest">[] = ["push", "pull", "legs"];

export const DAY_LABELS: Record<DayType, string> = {
  push: "Push",
  pull: "Pull",
  legs: "Legs",
  rest: "Rest",
};

export const WEEKDAYS: Weekday[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

export const SET_STYLE_LABELS: Record<SetStyle, string> = {
  reps: "Reps",
  amrap: "AMRAP",
  timed: "Timed",
};

/** Map JS getDay() (0=Sun) → our Weekday. */
export function weekdayFromDate(date = new Date()): Weekday {
  const map: Weekday[] = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  return map[date.getDay()];
}
