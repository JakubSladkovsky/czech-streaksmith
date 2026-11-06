export type DayType = "workout" | "freeze";
export type DayMap = Record<string, DayType>;

export const TOKEN_EVERY = 7;
export const MAX_TOKENS = 5;
export const MILESTONES = [7, 30, 100, 365];

export function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromKey(k: string): Date {
  const [y = 0, m = 1, d = 1] = k.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(k: string, n: number): string {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export interface SimResult {
  current: number;
  longest: number;
  tokens: number;
  /** workouts since last token (0..6) */
  progress: number;
  totalWorkouts: number;
  freezesEarned: number;
  freezesUsed: number;
  /** dates that should be stored as freeze days */
  freezeDates: string[];
}

/**
 * Pure streak engine. Stored freeze entries are ignored and re-derived,
 * so backfilled workouts automatically recalculate and rescue the streak.
 */
export function simulate(days: DayMap, today: string): SimResult {
  const workouts = Object.keys(days)
    .filter((k) => days[k] === "workout" && k <= today)
    .sort();
  const res: SimResult = {
    current: 0,
    longest: 0,
    tokens: 0,
    progress: 0,
    totalWorkouts: workouts.length,
    freezesEarned: 0,
    freezesUsed: 0,
    freezeDates: [],
  };
  if (workouts.length === 0) return res;

  let streak = 0;
  let alive = false;
  for (let d: string = workouts[0]!; d <= today; d = addDays(d, 1)) {
    if (days[d] === "workout") {
      streak++;
      alive = true;
      res.progress++;
      if (res.progress === TOKEN_EVERY) {
        res.progress = 0;
        if (res.tokens < MAX_TOKENS) {
          res.tokens++;
          res.freezesEarned++;
        }
      }
    } else if (d < today) {
      if (alive && res.tokens > 0) {
        res.tokens--;
        res.freezesUsed++;
        res.freezeDates.push(d);
      } else {
        streak = 0;
        alive = false;
        res.progress = 0;
      }
    }
    res.longest = Math.max(res.longest, streak);
  }
  res.current = streak;
  return res;
}

export function pluralDays(n: number): string {
  if (n === 1) return "1 den";
  if (n >= 2 && n <= 4) return `${n} dny`;
  return `${n} dní`;
}
