import { pluralDays } from "./streak";

/** Reminder times for a day: start, every N hours, last at most 21:00. */
export function reminderTimes(start: string, interval: number): string[] {
  const [h = 0, m = 0] = start.split(":").map(Number);
  const out: string[] = [];
  for (let t = h * 60 + m; t <= 21 * 60; t += interval * 60) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return out;
}

export interface LocalNow {
  date: string;
  minutes: number;
}

/** Wall-clock date and minute-of-day in the given IANA time zone. */
export function localNow(now: Date, timeZone: string): LocalNow {
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });
  } catch {
    return localNow(now, "Europe/Prague");
  }
  const parts = fmt.formatToParts(now);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { date: `${g("year")}-${g("month")}-${g("day")}`, minutes: Number(g("hour")) * 60 + Number(g("minute")) };
}

/** Minutes after a reminder time during which it may still be sent (covers a skipped scheduler tick). */
export const GRACE_MINUTES = 10;

/** The reminder slot ("YYYY-MM-DD HH:MM") that should go out now, or null. */
export function dueSlot(times: string[], now: LocalNow, lastSent: string | null): string | null {
  let due: string | null = null;
  for (const t of times) {
    const [h = 0, m = 0] = t.split(":").map(Number);
    const at = h * 60 + m;
    if (at <= now.minutes && now.minutes - at < GRACE_MINUTES) due = t;
  }
  if (!due) return null;
  const slot = `${now.date} ${due}`;
  return slot === lastSent ? null : slot;
}

export function reminderMessage(streak: number): { title: string; body: string } {
  if (streak > 0)
    return { title: "Nezapomeň na trénink 🔥", body: `Tvůj streak má ${pluralDays(streak)}. Dnes ještě chybí trénink.` };
  return { title: "Dnes je ideální den začít 💪", body: "Stačí pár minut pohybu a streak se rozjede." };
}
