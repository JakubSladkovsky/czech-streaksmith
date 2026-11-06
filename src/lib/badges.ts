import type { DayMap, SimResult } from "./streak";

export interface Badge {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  earned: boolean;
}

/** Badges derived purely from history + simulation. */
export function computeBadges(days: DayMap, sim: SimResult): Badge[] {
  const workouts = Object.keys(days).filter((k) => days[k] === "workout");
  const winter = workouts.filter((k) => {
    const m = Number(k.slice(5, 7));
    return m === 12 || m === 1 || m === 2;
  }).length;
  const best = sim.longest;
  return [
    { id: "first", title: "První krok", desc: "První trénink", emoji: "👟", earned: sim.totalWorkouts >= 1 },
    { id: "week", title: "První týden", desc: "7 dní v řadě", emoji: "🔥", earned: best >= 7 },
    { id: "month", title: "Měsíc v kuse", desc: "30 dní v řadě", emoji: "🏅", earned: best >= 30 },
    { id: "hundred", title: "Stovka", desc: "100 dní v řadě", emoji: "💯", earned: best >= 100 },
    { id: "year", title: "Celý rok", desc: "365 dní v řadě", emoji: "👑", earned: best >= 365 },
    { id: "rescue", title: "Mistr záchrany", desc: "Freeze zachránil streak", emoji: "🧊", earned: sim.freezesUsed >= 1 },
    { id: "winter", title: "Zimní bojovník", desc: "30 tréninků v zimě", emoji: "❄️", earned: winter >= 30 },
    { id: "fifty", title: "Padesátka", desc: "50 tréninků celkem", emoji: "💪", earned: sim.totalWorkouts >= 50 },
  ];
}
