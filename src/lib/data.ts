import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { simulate, toKey, type DayMap, type DayType } from "./streak";

export const daysKey = ["days"] as const;
export const settingsKey = ["settings"] as const;

export function useToday() {
  const [today, setToday] = useState(() => toKey(new Date()));
  useEffect(() => {
    const id = setInterval(() => setToday(toKey(new Date())), 60_000);
    return () => clearInterval(id);
  }, []);
  return today;
}

async function fetchDays(): Promise<DayMap> {
  const { data, error } = await supabase.from("days").select("date,type").limit(5000);
  if (error) throw error;
  const m: DayMap = {};
  for (const r of data ?? []) m[r.date] = r.type as DayType;
  return m;
}

export function useDays() {
  return useQuery({ queryKey: daysKey, queryFn: fetchDays });
}

/** Streak stats + daily rollover: persist auto-freezes, remove stale ones. */
export function useStreak() {
  const today = useToday();
  const q = useDays();
  const qc = useQueryClient();
  const sim = useMemo(() => simulate(q.data ?? {}, today), [q.data, today]);

  useEffect(() => {
    if (!q.data) return;
    const want = new Set(sim.freezeDates);
    const stored = Object.keys(q.data).filter((k) => q.data![k] === "freeze");
    const toAdd = [...want].filter((k) => !q.data![k]);
    const toDel = stored.filter((k) => !want.has(k));
    if (!toAdd.length && !toDel.length) return;
    (async () => {
      if (toAdd.length)
        await supabase.from("days").upsert(toAdd.map((date) => ({ date, type: "freeze" })));
      if (toDel.length) await supabase.from("days").delete().in("date", toDel);
      qc.invalidateQueries({ queryKey: daysKey });
    })();
  }, [q.data, sim.freezeDates, qc]);

  return { today, days: q.data ?? {}, sim, isLoading: q.isLoading };
}

function patch(qc: ReturnType<typeof useQueryClient>, fn: (m: DayMap) => DayMap) {
  const prev = qc.getQueryData<DayMap>(daysKey);
  qc.setQueryData<DayMap>(daysKey, fn({ ...(prev ?? {}) }));
  return prev;
}

export function useSetWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (date: string) => {
      const { error } = await supabase.from("days").upsert({ date, type: "workout" });
      if (error) throw error;
    },
    onMutate: async (date) => {
      await qc.cancelQueries({ queryKey: daysKey });
      return { prev: patch(qc, (m) => ({ ...m, [date]: "workout" })) };
    },
    onError: (_e, _d, ctx) => qc.setQueryData(daysKey, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: daysKey }),
  });
}

export function useDeleteDay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (date: string) => {
      const { error } = await supabase.from("days").delete().eq("date", date);
      if (error) throw error;
    },
    onMutate: async (date) => {
      await qc.cancelQueries({ queryKey: daysKey });
      return {
        prev: patch(qc, (m) => {
          delete m[date];
          return m;
        }),
      };
    },
    onError: (_e, _d, ctx) => qc.setQueryData(daysKey, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: daysKey }),
  });
}

export function useClearHistory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("days").delete().neq("date", "");
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: daysKey }),
  });
}

export interface Settings {
  notify_start: string;
  notify_interval_hours: number;
}

export function useSettings() {
  return useQuery({
    queryKey: settingsKey,
    queryFn: async (): Promise<Settings> => {
      const { data, error } = await supabase
        .from("settings")
        .select("notify_start,notify_interval_hours")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return data ?? { notify_start: "18:00", notify_interval_hours: 2 };
    },
  });
}

export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (s: Partial<Settings>) => {
      const { error } = await supabase.from("settings").upsert({ id: 1, ...s });
      if (error) throw error;
    },
    onMutate: (s) => {
      const prev = qc.getQueryData<Settings>(settingsKey);
      if (prev) qc.setQueryData(settingsKey, { ...prev, ...s });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: settingsKey }),
  });
}

/** Reminder times for today: start, every N hours, last at most 21:00. */
export function reminderTimes(start: string, interval: number): string[] {
  const [h = 0, m = 0] = start.split(":").map(Number);
  const out: string[] = [];
  for (let t = h * 60 + m; t <= 21 * 60; t += interval * 60) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return out;
}
