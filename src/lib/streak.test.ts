import { describe, it, expect } from "vitest";
import { simulate, addDays, pluralDays, type DayMap } from "./streak";

const T = "2026-03-20";
const run = (start: string, n: number, m: DayMap = {}) => {
  for (let i = 0; i < n; i++) m[addDays(start, i)] = "workout";
  return m;
};

describe("streak engine", () => {
  it("empty history = 0", () => {
    expect(simulate({}, T).current).toBe(0);
  });
  it("workout today extends streak by 1", () => {
    expect(simulate({ [T]: "workout" }, T).current).toBe(1);
  });
  it("today without check-in does not break the streak", () => {
    const m = run(addDays(T, -3), 3);
    expect(simulate(m, T).current).toBe(3);
  });
  it("missed past day without token breaks streak", () => {
    const m = run(addDays(T, -5), 3); // ends T-3, T-2 and T-1 missed
    expect(simulate(m, T).current).toBe(0);
  });
  it("7 workouts in a row earn 1 token", () => {
    const r = simulate(run(addDays(T, -6), 7), T);
    expect(r.tokens).toBe(1);
    expect(r.progress).toBe(0);
  });
  it("tokens capped at 5", () => {
    const r = simulate(run(addDays(T, -59), 60), T);
    expect(r.tokens).toBe(5);
    expect(r.freezesEarned).toBe(5);
  });
  it("missed day consumes a freeze and keeps streak", () => {
    const m = run(addDays(T, -8), 7); // T-8..T-2, T-1 missed
    const r = simulate(m, T);
    expect(r.current).toBe(7);
    expect(r.tokens).toBe(0);
    expect(r.freezeDates).toEqual([addDays(T, -1)]);
  });
  it("freeze day does not count toward next token", () => {
    const m = run(addDays(T, -14), 7); // T-14..T-8
    run(addDays(T, -6), 6, m); // T-7 freeze, then 6 workouts
    const r = simulate(m, T);
    expect(r.tokens).toBe(0);
    expect(r.progress).toBe(6);
    expect(r.current).toBe(13);
  });
  it("two missed days with one token breaks streak", () => {
    const m = run(addDays(T, -9), 7); // ends T-3
    expect(simulate(m, T).current).toBe(0);
  });
  it("backfilling a workout rescues a broken streak", () => {
    const m = run(addDays(T, -5), 3); // T-5..T-3
    m[addDays(T, -1)] = "workout";
    expect(simulate(m, T).current).toBe(1);
    m[addDays(T, -2)] = "workout";
    expect(simulate(m, T).current).toBe(5);
  });
  it("backfill removes a previously needed freeze", () => {
    const m = run(addDays(T, -8), 7);
    m[addDays(T, -1)] = "freeze";
    m[addDays(T, -1)] = "workout";
    const r = simulate(m, T);
    expect(r.freezeDates).toEqual([]);
    expect(r.current).toBe(8);
  });
  it("longest streak survives a break", () => {
    const m = run("2026-01-01", 10);
    run(addDays(T, -1), 2, m);
    const r = simulate(m, T);
    expect(r.longest).toBe(10);
    expect(r.current).toBe(2);
  });
  it("czech plurals", () => {
    expect(pluralDays(1)).toBe("1 den");
    expect(pluralDays(2)).toBe("2 dny");
    expect(pluralDays(5)).toBe("5 dní");
  });
});
