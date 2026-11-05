import { describe, it, expect } from "vitest";
import { reminderTimes } from "./data";

describe("reminder times", () => {
  it("every 3h from 12:00, last no later than 21:00", () => {
    expect(reminderTimes("12:00", 3)).toEqual(["12:00", "15:00", "18:00", "21:00"]);
  });
  it("stops before passing 21:00", () => {
    expect(reminderTimes("18:00", 2)).toEqual(["18:00", "20:00"]);
  });
});
