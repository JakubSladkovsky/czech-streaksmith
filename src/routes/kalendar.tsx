import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Confirm, czDate } from "@/components/Confirm";
import { useDeleteDay, useSetWorkout, useStreak } from "@/lib/data";
import { toKey, type DayMap } from "@/lib/streak";
import { checkUnlocked } from "@/lib/gate.functions";

export const Route = createFileRoute("/kalendar")({
  beforeLoad: async () => {
    const { unlocked } = await checkUnlocked();
    if (!unlocked) throw redirect({ to: "/unlock" });
  },
  head: () => ({
    meta: [
      { title: "Kalendář – StreakFit" },
      { name: "description", content: "Měsíční a roční přehled tvých tréninků a freeze dní." },
      { property: "og:title", content: "Kalendář – StreakFit" },
      { property: "og:description", content: "Měsíční a roční přehled tréninků." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/kalendar" },
      { property: "og:image", content: "https://id-preview--1b7761d4-b9d3-4dd0-a8a3-6b3d0518669d.lovable.app/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://id-preview--1b7761d4-b9d3-4dd0-a8a3-6b3d0518669d.lovable.app/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "/kalendar" }],
  }),
  component: CalendarPage,
});

const MONTHS = ["Leden", "Únor", "Březen", "Duben", "Květen", "Červen", "Červenec", "Srpen", "Září", "Říjen", "Listopad", "Prosinec"];
const WD = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];

const color = (t?: string) => (t === "workout" ? "bg-flame text-primary-foreground" : t === "freeze" ? "bg-freeze text-freeze-foreground" : "bg-empty/60");

function monthCells(y: number, m: number) {
  const first = new Date(y, m, 1);
  const pad = (first.getDay() + 6) % 7;
  const n = new Date(y, m + 1, 0).getDate();
  return [...Array(pad).fill(null), ...Array.from({ length: n }, (_, i) => toKey(new Date(y, m, i + 1)))];
}

function CalendarPage() {
  const { today, days, isLoading } = useStreak();
  const now = new Date();
  const [mode, setMode] = useState<"month" | "year">("month");
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [pick, setPick] = useState<string | null>(null);
  const add = useSetWorkout();
  const del = useDeleteDay();

  const atCurrent = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const shift = (d: number) => setYm(({ y, m }) => { const t = new Date(y, m + d, 1); return { y: t.getFullYear(), m: t.getMonth() }; });

  return (
    <AppShell>
      <div data-state={isLoading ? "loading" : "ready"}>
        <PageTitle>Kalendář</PageTitle>
        <div className="mb-4 grid grid-cols-2 rounded-2xl bg-card p-1" role="tablist">
          {(["month", "year"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
              className={`rounded-xl py-2 text-sm font-semibold ${mode === k ? "bg-secondary text-foreground" : "text-muted-foreground"}`}>
              {k === "month" ? "Měsíc" : "Rok"}
            </button>
          ))}
        </div>

        {mode === "month" ? (
          <div className="rounded-3xl bg-card p-4">
            <div className="mb-4 flex items-center justify-between">
              <button aria-label="Předchozí měsíc" onClick={() => shift(-1)} className="rounded-full p-2 hover:bg-secondary"><ChevronLeft /></button>
              <span className="font-display text-lg font-bold">{MONTHS[ym.m]} {ym.y}</span>
              <button aria-label="Další měsíc" disabled={atCurrent} onClick={() => shift(1)} className="rounded-full p-2 hover:bg-secondary disabled:opacity-30"><ChevronRight /></button>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {WD.map((w) => <span key={w} className="text-xs text-muted-foreground">{w}</span>)}
              {monthCells(ym.y, ym.m).map((k, i) =>
                k ? (
                  <button key={k} data-testid={`day-${k}`} disabled={k > today} onClick={() => setPick(k)}
                    aria-label={`${czDate(k)}: ${days[k] === "workout" ? "trénink" : days[k] === "freeze" ? "freeze" : "nic"}`}
                    className={`aspect-square rounded-xl text-sm font-semibold disabled:opacity-25 ${color(days[k])} ${k === today ? "ring-2 ring-foreground" : ""}`}>
                    {Number(k.slice(8))}
                  </button>
                ) : <span key={`p${i}`} />,
              )}
            </div>
          </div>
        ) : (
          <YearView y={ym.y} days={days} today={today} onYear={(d) => setYm((s) => ({ ...s, y: s.y + d }))} />
        )}

        <div className="mt-4 flex justify-center gap-5 text-sm text-muted-foreground">
          <Legend c="bg-flame" l="Trénink" /><Legend c="bg-freeze" l="Freeze" /><Legend c="bg-empty" l="Nic" />
        </div>
      </div>

      <Confirm
        open={!!pick}
        onOpenChange={(o) => !o && setPick(null)}
        title={pick && days[pick] ? "Smazat záznam?" : "Doplnit trénink?"}
        description={pick ? czDate(pick) : ""}
        destructive={!!(pick && days[pick])}
        confirmLabel={pick && days[pick] ? "Smazat" : "Doplnit"}
        onConfirm={() => {
           const k = pick;
           if (!k) return;
          setPick(null);
          days[k] ? del.mutate(k) : add.mutate(k);
        }}
      />
    </AppShell>
  );
}

function Legend({ c, l }: { c: string; l: string }) {
  return <span className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded ${c}`} />{l}</span>;
}

function YearView({ y, days, today, onYear }: { y: number; days: DayMap; today: string; onYear: (d: number) => void }) {
  return (
    <div className="rounded-3xl bg-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <button aria-label="Předchozí rok" onClick={() => onYear(-1)} className="rounded-full p-2 hover:bg-secondary"><ChevronLeft /></button>
        <span className="font-display text-lg font-bold">{y}</span>
        <button aria-label="Další rok" disabled={y >= new Date().getFullYear()} onClick={() => onYear(1)} className="rounded-full p-2 hover:bg-secondary disabled:opacity-30"><ChevronRight /></button>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {MONTHS.map((name, m) => (
          <div key={name}>
            <p className="mb-1 text-xs text-muted-foreground">{name}</p>
            <div className="grid grid-cols-7 gap-0.5">
              {monthCells(y, m).map((k, i) =>
                k ? <span key={k} title={k} className={`aspect-square rounded-[3px] ${k > today ? "bg-empty/20" : color(days[k])}`} /> : <span key={`p${i}`} />,
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
