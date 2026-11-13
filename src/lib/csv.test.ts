import { describe, expect, it } from "vitest";
import { parseHistoryCsv } from "./csv";

describe("parseHistoryCsv", () => {
  it("reads an exported file", () => {
    const r = parseHistoryCsv("\ufeffdatum,typ\n2026-01-01,trénink\n2026-01-02,freeze\n");
    expect(r.rows).toEqual([{ date: "2026-01-01", type: "workout" }, { date: "2026-01-02", type: "freeze" }]);
    expect(r.skipped).toBe(0);
  });
  it("skips invalid lines", () => {
    const r = parseHistoryCsv("datum,typ\nfoo,trénink\n2026-01-03,běh\n2026-01-04,trénink");
    expect(r.rows).toHaveLength(1);
    expect(r.skipped).toBe(2);
  });
});
