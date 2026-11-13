import { supabase } from "@/integrations/supabase/client";
import { OfflineStore, type Transport } from "./offline-store";
import { toKey, type DayMap, type DayType } from "./streak";

const transport: Transport = {
  async read() {
    const [days, settings] = await Promise.all([
      supabase.from("days").select("date,type").limit(5000),
      supabase.from("settings").select("notify_start,notify_interval_hours").eq("id", 1).maybeSingle(),
    ]);
    if (days.error) throw days.error;
    if (settings.error) throw settings.error;
    const map: DayMap = {};
    for (const row of days.data ?? []) map[row.date] = row.type as DayType;
    return { days: map, settings: settings.data ?? { notify_start: "18:00", notify_interval_hours: 2 } };
  },
  async write(operation) {
    const result = operation.kind === "settings"
      ? await supabase.from("settings").upsert({ id: 1, ...operation.values })
      : operation.kind === "clear"
        ? await supabase.from("days").delete().neq("date", "")
        : operation.kind === "delete"
          ? await supabase.from("days").delete().eq("date", operation.date)
          : await supabase.from("days").upsert(operation.rows);
    if (result.error) throw result.error;
  },
  async freezes(days, dates) {
    const want = new Set(dates);
    const add = dates.filter((date) => !days[date]);
    const remove = Object.keys(days).filter((date) => days[date] === "freeze" && !want.has(date));
    if (add.length) {
      const { error } = await supabase.from("days").upsert(add.map((date) => ({ date, type: "freeze" })));
      if (error) throw error;
    }
    if (remove.length) {
      // Never erase a workout another action has replaced a freeze with.
      const { error } = await supabase.from("days").delete().in("date", remove).eq("type", "freeze");
      if (error) throw error;
    }
  },
};

let store: OfflineStore | undefined;
/** Called only after hydration or in a browser event/query. */
export function getOfflineStore() {
  if (!store) store = new OfflineStore(localStorage, transport, () => navigator.onLine, () => toKey(new Date()));
  return store;
}