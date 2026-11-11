import { describe, it, expect } from "vitest";
import { dueSlot, localNow } from "./reminder-slot";

const times = ["18:00", "20:00"];

describe("reminder slot", () => {
  it("sends exactly at the reminder time", () => {
    expect(dueSlot(times, { date: "2026-11-11", minutes: 18 * 60 }, null)).toBe("2026-11-11 18:00");
  });
  it("still sends a few minutes late if a tick was missed", () => {
    expect(dueSlot(times, { date: "2026-11-11", minutes: 18 * 60 + 9 }, null)).toBe("2026-11-11 18:00");
  });
  it("does not send outside the window", () => {
    expect(dueSlot(times, { date: "2026-11-11", minutes: 18 * 60 + 10 }, null)).toBeNull();
    expect(dueSlot(times, { date: "2026-11-11", minutes: 17 * 60 + 59 }, null)).toBeNull();
  });
  it("never sends the same slot twice", () => {
    expect(dueSlot(times, { date: "2026-11-11", minutes: 18 * 60 + 1 }, "2026-11-11 18:00")).toBeNull();
  });
  it("uses Prague wall-clock time (UTC+1 in winter)", () => {
    expect(localNow(new Date("2026-11-11T17:00:00Z"), "Europe/Prague")).toEqual({ date: "2026-11-11", minutes: 18 * 60 });
  });
});
