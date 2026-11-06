import { describe, it, expect } from "vitest";
import { computeBadges } from "./badges";
import { addDays, simulate, type DayMap } from "./streak";

const T = "2026-03-20";
const run = (start: string, n: number, m: DayMap = {}) => {
  for (let i = 0; i < n; i++) m[addDays(start, i)] = "workout";
  return m;
};
const earned = (m: DayMap) =>
  computeBadges(m, simulate(m, T)).filter((b) => b.earned).map((b) => b.id);

describe("badges", () => {
  it("none for empty history", () => expect(earned({})).toEqual([]));
  it("7-day streak earns První týden", () => {
    expect(earned(run(addDays(T, -6), 7))).toContain("week");
    expect(earned(run(addDays(T, -5), 6))).not.toContain("week");
  });
  it("used freeze earns Mistr záchrany", () => {
    const m = run(addDays(T, -9), 7);
    m[addDays(T, -1)] = "workout"; // gap at T-2 rescued
    expect(earned(m)).toContain("rescue");
  });
  it("30 winter workouts earns Zimní bojovník", () => {
    expect(earned(run("2026-01-01", 30))).toContain("winter");
    expect(earned(run("2026-01-01", 29))).not.toContain("winter");
  });
});
