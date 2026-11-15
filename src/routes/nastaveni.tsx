import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { parseHistoryCsv, type DayType } from "@/lib/csv";
import { toast } from "sonner";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Confirm } from "@/components/Confirm";
import { Button } from "@/components/ui/button";
import { reminderTimes, useClearHistory, useDeleteDay, useImportDays, useSaveSettings, useSettings, useStreak } from "@/lib/data";
import { inIframe, isIos, isStandalone } from "@/lib/device";
import { currentSubscription, disablePush, enablePush, pushSupported } from "@/lib/push-client";
import { sendTestPush } from "@/lib/push.functions";
import { checkUnlocked, lockSite } from "@/lib/gate.functions";

export const Route = createFileRoute("/nastaveni")({
  beforeLoad: async () => {
    const { unlocked } = await checkUnlocked();
    if (!unlocked) throw redirect({ to: "/unlock" });
  },
  head: () => ({
    meta: [
      { title: "Nastavení – StreakFit" },
      { name: "description", content: "Připomínky, export historie a správa dat." },
      { property: "og:title", content: "Nastavení – StreakFit" },
      { property: "og:description", content: "Připomínky a správa dat." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/nastaveni" },
      { property: "og:image", content: "https://id-preview--1b7761d4-b9d3-4dd0-a8a3-6b3d0518669d.lovable.app/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://id-preview--1b7761d4-b9d3-4dd0-a8a3-6b3d0518669d.lovable.app/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "/nastaveni" }],
  }),
  component: SettingsPage,
});

const QUICK = ["06:00", "10:00", "12:00", "15:00", "18:00"];

function SettingsPage() {
  const router = useRouter();
  const { data: s, isLoading } = useSettings();
  const save = useSaveSettings();
  const { today, days } = useStreak();
  const delDay = useDeleteDay();
  const clear = useClearHistory();
  const [confirm, setConfirm] = useState<"today" | "all" | null>(null);
  const [push, setPush] = useState<"loading" | "on" | "off" | "denied" | "unsupported" | "ios-install">("loading");
  const [busy, setBusy] = useState(false);
  const importDays = useImportDays();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ date: string; type: DayType }[] | null>(null);
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const { rows, skipped } = parseHistoryCsv(await f.text());
    if (fileRef.current) fileRef.current.value = "";
    if (!rows.length) return void toast.error("V souboru jsem nenašel žádné platné dny.");
    if (skipped) toast.warning(`${skipped} neplatných řádků bude přeskočeno.`);
    setPending(rows);
  };
  useEffect(() => {
    if (isIos() && !isStandalone()) return setPush("ios-install");
    if (!pushSupported()) return setPush("unsupported");
    if (Notification.permission === "denied") return setPush("denied");
    currentSubscription().then((sub) => setPush(sub ? "on" : "off"), () => setPush("off"));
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

  const turnOn = async () => {
    if (inIframe()) {
      toast.error("Otevři aplikaci v samostatném okně nebo na telefonu, v náhledu editoru připomínky nejdou zapnout.");
      return;
    }
    setBusy(true);
    try {
      await enablePush();
      setPush("on");
      toast.success("Připomínky jsou zapnuté 🔥");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg === "denied") setPush("denied");
      else if (msg !== "dismissed") toast.error("Připomínky se nepodařilo zapnout. Zkus to prosím znovu.");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      await disablePush();
      setPush("off");
      toast("Připomínky vypnuté");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    try {
      const sub = await currentSubscription();
      const r = sub ? await sendTestPush({ data: { endpoint: sub.endpoint } }) : { ok: false };
      if (r.ok) toast.success("Zkušební notifikace odeslána");
      else toast.error("Zkušební notifikaci se nepodařilo odeslat. Zkus připomínky vypnout a znovu zapnout.");
    } finally {
      setBusy(false);
    }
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
          <div className="mt-4" data-testid="push-state" data-push={push}>
            {push === "on" ? (
              <>
                <p className="text-sm text-flame">Připomínky zapnuté ✓ Přijdou jen ve dny, kdy ještě nemáš zapsaný trénink.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button variant="secondary" className="rounded-2xl" disabled={busy} onClick={test}>Poslat zkušební</Button>
                  <Button variant="secondary" className="rounded-2xl" disabled={busy} onClick={turnOff}>Vypnout</Button>
                </div>
              </>
            ) : push === "ios-install" ? (
              <p className="text-sm text-muted-foreground">
                Na iPhonu připomínky fungují jen z aplikace na ploše. V Safari klepni na Sdílet → „Přidat na plochu“, otevři StreakFit z plochy a zapni je tady.
              </p>
            ) : push === "unsupported" ? (
              <p className="text-sm text-muted-foreground">Tento prohlížeč připomínky nepodporuje.</p>
            ) : push === "denied" ? (
              <p className="text-sm text-muted-foreground">Notifikace jsou zablokované. Povol je v nastavení prohlížeče u této stránky.</p>
            ) : (
              <Button onClick={turnOn} disabled={busy || push === "loading"} className="w-full rounded-2xl bg-flame-gradient text-primary-foreground">
                Zapnout připomínky
              </Button>
            )}
          </div>
        </section>

        <section className="space-y-2 rounded-3xl bg-card p-5">
          <h2 className="mb-2 font-display text-lg font-bold">Data</h2>
          <Button variant="secondary" className="w-full rounded-2xl" onClick={exportCsv}>Exportovat historii (CSV)</Button>
          <Button variant="secondary" className="w-full rounded-2xl" disabled={importDays.isPending} onClick={() => fileRef.current?.click()}>Nahrát historii ze zálohy (CSV)</Button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" data-testid="import-file" onChange={(e) => onFile(e.target.files?.[0])} />
          <Button variant="secondary" className="w-full rounded-2xl" disabled={!days[today]} onClick={() => setConfirm("today")}>Smazat dnešní záznam</Button>
          <Button variant="destructive" className="w-full rounded-2xl" onClick={() => setConfirm("all")}>Smazat celou historii</Button>
        </section>

        <section className="rounded-3xl bg-card p-5">
          <h2 className="mb-2 font-display text-lg font-bold">Přístup</h2>
          <Button
            variant="secondary"
            className="w-full rounded-2xl"
            data-testid="lock-app"
            onClick={async () => {
              await lockSite();
              await router.navigate({ to: "/unlock" });
            }}
          >
            Zamknout aplikaci
          </Button>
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
      <Confirm
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title="Nahrát zálohu?"
        description={pending ? `Nalezeno ${pending.length} dní. Stejné dny se přepíšou, ostatní záznamy zůstanou.` : ""}
        confirmLabel="Nahrát"
        onConfirm={() => {
          const rows = pending;
          if (!rows) return;
          setPending(null);
          importDays.mutate(rows, {
            onSuccess: () => toast.success(`Nahráno ${rows.length} dní`),
            onError: () => toast.error("Nahrání se nepovedlo"),
          });
        }}
      />
    </AppShell>
  );
}
