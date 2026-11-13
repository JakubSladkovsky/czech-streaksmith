import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { simulate, toKey, type DayMap } from "./streak";
import { getOfflineStore } from "./offline";
import { derivedDays, type Operation } from "./offline-store";
export type { Settings } from "./offline-store";
export { reminderTimes } from "./reminder-slot";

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

export function useDays() {
  return useQuery({
    queryKey: daysKey,
    networkMode: "always",
    queryFn: async (): Promise<DayMap> => {
      const store = getOfflineStore();
      if (!store.state.loaded && navigator.onLine) await store.sync();
      return store.state.days;
    },
    staleTime: Infinity,
    retry: false,
  });
}

export function useStreak() {
  const today = useToday();
  const q = useDays();
  const days = useMemo(() => derivedDays(q.data ?? {}, today), [q.data, today]);
  const sim = useMemo(() => simulate(days, today), [days, today]);
  return { today, days, sim, isLoading: q.isLoading };
}

function useLocalMutation<T>(operation: (value: T) => Operation) {
  const qc = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: async (value: T) => {
      const store = getOfflineStore();
      store.enqueue(operation(value));
      qc.setQueryData(daysKey, store.state.days);
      qc.setQueryData(settingsKey, store.state.settings);
    },
    onError: () => toast.error("Změna se neuložila do zařízení. Zkontroluj volné místo a povolení ukládání dat."),
  });
}

export function useSetWorkout() {
  return useLocalMutation((date: string) => ({ kind: "upsert", rows: [{ date, type: "workout" }] }));
}
export function useDeleteDay() {
  return useLocalMutation((date: string) => ({ kind: "delete", date }));
}
export function useClearHistory() {
  return useLocalMutation((_value: void) => ({ kind: "clear" }));
}
export function useImportDays() {
  return useLocalMutation((rows: { date: string; type: "workout" | "freeze" }[]) => ({ kind: "upsert", rows }));
}
export function useSettings() {
  return useQuery({
    queryKey: settingsKey,
    networkMode: "always",
    queryFn: async () => {
      const store = getOfflineStore();
      if (!store.state.loaded && navigator.onLine) await store.sync();
      return store.state.settings;
    },
    staleTime: Infinity,
    retry: false,
  });
}
export function useSaveSettings() {
  return useLocalMutation((values: Partial<import("./offline-store").Settings>) => ({ kind: "settings", values }));
}