export type DayType = "workout" | "freeze";

/** Parse a StreakFit CSV export ("datum,typ"). Returns valid rows and count of skipped lines. */
export function parseHistoryCsv(text: string): { rows: { date: string; type: DayType }[]; skipped: number } {
  const lines = text.replace(/^\ufeff/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const map = new Map<string, DayType>();
  let skipped = 0;
  for (const line of lines) {
    const [d = "", t = ""] = line.split(/[,;]/).map((s) => s.trim().toLowerCase());
    if (d === "datum") continue;
    const type: DayType | null = t === "trénink" || t === "workout" ? "workout" : t === "freeze" ? "freeze" : null;
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T00:00:00Z"));
    if (!type || !valid) { skipped++; continue; }
    map.set(d, type);
  }
  return { rows: [...map].map(([date, type]) => ({ date, type })), skipped };
}
