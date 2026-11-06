import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Confirm } from "@/components/Confirm";
import { Button } from "@/components/ui/button";
import { reminderTimes, useClearHistory, useDeleteDay, useSaveSettings, useSettings, useStreak } from "@/lib/data";

export const Route = createFileRoute("/nastaveni")({
  head: () => ({
    meta: [
      { title: "Nastavení – StreakFit" },
      { name: "description", content: "Připomínky, export historie a správa dat." },
      { property: "og:title", content: "Nastavení – StreakFit" },
      { property: "og:description", content: "Připomínky a správa dat." },
    ],
  }),
  component: SettingsPage,
});

const QUICK = ["06:00", "10:00", "12:00", "15:00", "18:00"];

function SettingsPage() {
  const { data: s, isLoading } = useSettings();
  const save = useSaveSettings();
  const { today, days } = useStreak();
  const delDay = useDeleteDay();
  const clear = useClearHistory();
  const [confirm, setConfirm] = useState<"today" | "all" | null>(null);
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => {
    if (typeof Notification !== "undefined") setPerm(Notification.permission);
  }, []);

  const start = s?.notify_start ?? "18:00";
  const interval = s?.notify_interval_hours ?? 2;

  const exportCsv = () => {
    const rows = ["datum,typ", ...Object.keys(days).sort().map((k) => `${k},${days[k] === "workout" ? "trénink" : "freeze"}`)];
    const url = URL.createObjectURL(new Blob(["\ufeff" + rows.join("\n")], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `streakfit-${today}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleNotif = async () => {
    if (typeof Notification === "undefined") {
      toast.error("Tento prohlížeč notifikace nepodporuje.");
      return;
    }
    if (perm === "granted") {
      toast("Notifikace vypneš v nastavení prohlížeče.");
      return;
    }
    const p = await Notification.requestPermission();
    setPerm(p);
    if (p === "granted") new Notification("StreakFit", { body: "Připomínky jsou zapnuté 🔥" });
  };

  return (
    <AppShell>
      <div data-state={isLoading ? "loading" : "ready"} className="space-y-4">
        <PageTitle>Nastavení</PageTitle>

        <section className="rounded-3xl bg-card p-5">
          <h2 className="font-display text-lg font-bold">Připomínky</h2>
          <label className="mt-4 block text-sm text-muted-foreground" htmlFor="start">Čas první notifikace</label>
          <input id="start" type="time" value={start} data-testid="notify-start"
            onChange={(e) => e.target.value && save.mutate({ notify_start: e.target.value })}
            className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 font-display text-lg" />
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button key={q} onClick={() => save.mutate({ notify_start: q })}
                className={`rounded-full px-3 py-1 text-sm ${q === start ? "bg-flame text-primary-foreground" : "bg-secondary"}`}>{q}</button>
            ))}
          </div>
          <label className="mt-4 block text-sm text-muted-foreground" htmlFor="int">Interval: každé {interval} h</label>
          <input id="int" type="range" min={1} max={6} value={interval} aria-label="Interval připomínek v hodinách"
            onChange={(e) => save.mutate({ notify_interval_hours: Number(e.target.value) })}
            className="mt-1 w-full accent-[var(--flame)]" />
          <p className="mt-2 text-sm text-muted-foreground">
            Dnes: {reminderTimes(start, interval).join(", ") || "žádné (po 21:00)"}
          </p>
          <Button onClick={toggleNotif} variant="secondary" className="mt-4 w-full rounded-2xl">
            {perm === "granted" ? "Notifikace zapnuté ✓" : perm === "denied" ? "Notifikace zablokované" : "Zapnout notifikace"}
          </Button>
        </section>

        <section className="space-y-2 rounded-3xl bg-card p-5">
          <h2 className="mb-2 font-display text-lg font-bold">Data</h2>
          <Button variant="secondary" className="w-full rounded-2xl" onClick={exportCsv}>Exportovat historii (CSV)</Button>
          <Button variant="secondary" className="w-full rounded-2xl" disabled={!days[today]} onClick={() => setConfirm("today")}>Smazat dnešní záznam</Button>
          <Button variant="destructive" className="w-full rounded-2xl" onClick={() => setConfirm("all")}>Smazat celou historii</Button>
        </section>
      </div>

      <Confirm
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        destructive
        title={confirm === "all" ? "Smazat celou historii?" : "Smazat dnešní záznam?"}
        description={confirm === "all" ? "Všechny tréninky a freezy budou nenávratně smazány. Nastavení zůstane." : undefined}
        confirmLabel="Smazat"
        onConfirm={() => {
          if (confirm === "all") clear.mutate(undefined, { onSuccess: () => toast.success("Historie smazána") });
          else delDay.mutate(today);
          setConfirm(null);
        }}
      />
    </AppShell>
  );
}
