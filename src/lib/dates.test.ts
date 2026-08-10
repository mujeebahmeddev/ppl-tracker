import { describe, expect, it } from "vitest";
import { monthGrid, parseDateKey, toDateKey } from "@/lib/dates";
import { WEEKDAY_LABELS, weekdayFromDate } from "@/lib/types";

describe("dates", () => {
  it("formats local date keys as YYYY-MM-DD", () => {
    expect(toDateKey(new Date(2026, 7, 10))).toBe("2026-08-10");
  });

  it("parses date keys back to local midnight", () => {
    const d = parseDateKey("2026-08-10");
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(7);
    expect(d.getDate()).toBe(10);
  });

  it("builds a Monday-first month grid with padding", () => {
    // August 2026 starts on Saturday
    const cells = monthGrid(new Date(2026, 7, 1));
    expect(cells.length % 7).toBe(0);
    expect(cells[0]).toBeNull();
    expect(cells.filter(Boolean)[0]).toBe("2026-08-01");
    expect(cells.filter(Boolean).at(-1)).toBe("2026-08-31");
  });

  it("maps JS weekdays correctly", () => {
    // 2026-08-10 is a Monday
    expect(WEEKDAY_LABELS[weekdayFromDate(new Date(2026, 7, 10))]).toBe(
      "Monday",
    );
    expect(WEEKDAY_LABELS[weekdayFromDate(new Date(2026, 7, 16))]).toBe(
      "Sunday",
    );
  });
});
