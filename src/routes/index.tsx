import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Flame, Share2, Snowflake } from "lucide-react";
import { celebrate } from "@/lib/celebrate";
import { shareStreak } from "@/lib/share";
import { AppShell } from "@/components/AppShell";
import { InstallBanner } from "@/components/InstallBanner";
import { Confirm, czDate } from "@/components/Confirm";
import { Button } from "@/components/ui/button";
import { useDeleteDay, useSetWorkout, useStreak } from "@/lib/data";
import { addDays, fromKey, MAX_TOKENS, MILESTONES, pluralDays, TOKEN_EVERY } from "@/lib/streak";
import { checkUnlocked } from "@/lib/gate.functions";

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    const { unlocked } = await checkUnlocked();
    if (!unlocked) throw redirect({ to: "/unlock" });
  },
  head: () => ({
    meta: [
      { title: "StreakFit – Dnes" },
      { name: "description", content: "Každodenní cvičení, streak a freeze tokeny na jednom místě." },
      { property: "og:title", content: "StreakFit – Dnes" },
      { property: "og:description", content: "Každodenní cvičení, streak a freeze tokeny." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { property: "og:image", content: "https://id-preview--1b7761d4-b9d3-4dd0-a8a3-6b3d0518669d.lovable.app/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://id-preview--1b7761d4-b9d3-4dd0-a8a3-6b3d0518669d.lovable.app/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Today,
});

const WD = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];

function Today() {
  const { today, days, sim, isLoading } = useStreak();
  const checkin = useSetWorkout();
  const undo = useDeleteDay();
  const [undoOpen, setUndoOpen] = useState(false);
  const doneToday = days[today] === "workout";
  const [backfill, setBackfill] = useState<string | null>(null);
  const [justDone, setJustDone] = useState<string[]>([]);
  const [milestone, setMilestone] = useState<number | null>(null);
  const prevStreak = useRef<number | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (prevStreak.current !== null && sim.current > prevStreak.current && MILESTONES.includes(sim.current))
      setMilestone(sim.current);
    prevStreak.current = sim.current;
  }, [sim.current, isLoading]);

  const dow = (fromKey(today).getDay() + 6) % 7;
  const monday = addDays(today, -dow);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const missed = Array.from({ length: 7 }, (_, i) => addDays(today, -(i + 1))).filter(
    (d) => (!days[d] || justDone.includes(d)) && d >= addDays(today, -7),
  );

  const R = 92;
  const C = 2 * Math.PI * R;
  const frac = sim.tokens >= MAX_TOKENS ? 1 : sim.progress / TOKEN_EVERY;

  return (
    <AppShell>
      <div data-state={isLoading ? "loading" : "ready"} data-testid="today">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-display text-xl font-extrabold">
            Streak<span className="text-flame">Fit</span>
          </span>
          <span className="text-sm capitalize text-muted-foreground">{czDate(today)}</span>
        </div>

        <InstallBanner />

        <div className="relative mx-auto my-6 h-56 w-56" aria-label={`Aktuální streak ${pluralDays(sim.current)}`}>
          <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
            <circle cx="100" cy="100" r={R} fill="none" stroke="var(--empty)" strokeWidth="10" />
            <circle
              cx="100" cy="100" r={R} fill="none" stroke="var(--flame)" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - frac)}
              style={{ transition: "stroke-dashoffset .6s ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Flame className="h-8 w-8 text-flame" />
            <span data-testid="streak-count" className="font-display text-7xl font-extrabold leading-none">
              {sim.current}
            </span>
            <span className="text-sm text-muted-foreground">
              {sim.current === 1 ? "den" : sim.current >= 2 && sim.current <= 4 ? "dny" : "dní"} v řadě
            </span>
          </div>
        </div>

        <div className="mb-5 flex justify-between rounded-3xl bg-card p-4" aria-label="Tento týden">
          {week.map((d, i) => {
            const t = days[d];
            return (
              <div key={d} className="flex flex-col items-center gap-2">
                <span className={`text-xs ${d === today ? "font-bold text-foreground" : "text-muted-foreground"}`}>{WD[i]}</span>
                <span
                  aria-label={`${d}: ${t === "workout" ? "cvičeno" : t === "freeze" ? "freeze" : "nic"}`}
                  className={`h-7 w-7 rounded-full ${t === "workout" ? "bg-flame" : t === "freeze" ? "bg-freeze" : "bg-empty"} ${d === today ? "ring-2 ring-foreground/40 ring-offset-2 ring-offset-card" : ""}`}
                />
              </div>
            );
          })}
        </div>

        <div className="mb-5 rounded-3xl bg-card p-5" data-testid="freeze-card">
          <div className="flex items-center gap-3">
            <Snowflake className="h-6 w-6 text-freeze" />
            <span className="font-display text-lg font-bold">Freeze tokeny</span>
            <span className="ml-auto font-display text-2xl font-extrabold text-freeze">
              {sim.tokens}/{MAX_TOKENS}
            </span>
          </div>
          <div className="mt-3 flex gap-2">
            {Array.from({ length: MAX_TOKENS }, (_, i) => (
              <span key={i} className={`h-2 flex-1 rounded-full ${i < sim.tokens ? "bg-freeze" : "bg-empty"}`} />
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {sim.tokens >= MAX_TOKENS
              ? "Máš maximum tokenů."
              : `Další token za ${pluralDays(TOKEN_EVERY - sim.progress)} tréninku.`}{" "}
            Každých 7 dní v řadě získáš token, který automaticky zachrání vynechaný den.
          </p>
        </div>

        <Button
          data-testid="checkin"
          disabled={doneToday || isLoading}
          onClick={() => {
            celebrate();
            checkin.mutate(today);
          }}
          className="h-16 w-full rounded-3xl bg-flame-gradient font-display text-lg font-extrabold text-primary-foreground shadow-flame disabled:opacity-60"
        >
          {doneToday ? "Dnes odcvičeno ✓" : "Dnes jsem cvičil"}
        </Button>
        {doneToday && (
          <button
            data-testid="undo-today"
            onClick={() => setUndoOpen(true)}
            className="mt-2 w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Omyl? Vrátit dnešní záznam
          </button>
        )}

        <Button
          variant="secondary"
          data-testid="share"
          disabled={isLoading}
          onClick={() => shareStreak(sim.current, sim.longest, sim.totalWorkouts)}
          className="mt-3 h-12 w-full rounded-3xl"
        >
          <Share2 className="h-4 w-4" /> Sdílet streak
        </Button>

        {!isLoading && missed.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 font-display text-lg font-bold">Zapomněl jsi zadat trénink?</h2>
            <div className="grid grid-cols-2 gap-3">
              {missed.map((d) => {
                const done = justDone.includes(d);
                return (
                  <button
                    key={d}
                    data-testid={`backfill-${d}`}
                    disabled={done}
                    onClick={() => setBackfill(d)}
                    className={`rounded-2xl border p-3 text-left text-sm capitalize transition ${done ? "animate-pop border-flame bg-flame/15 text-flame" : "border-border bg-card hover:border-flame"}`}
                  >
                    {done ? "Hotovo ✓" : czDate(d)}
                  </button>
                );
              })}
            </div>
            <Link to="/kalendar" className="mt-3 inline-block text-sm text-flame underline-offset-4 hover:underline">
              Starší dny doplníš v kalendáři →
            </Link>
          </section>
        )}
      </div>

      <Confirm
        open={undoOpen}
        onOpenChange={setUndoOpen}
        destructive
        title="Vrátit dnešní trénink?"
        description="Dnešní záznam se smaže a streak se přepočítá."
        confirmLabel="Vrátit"
        onConfirm={() => {
          setUndoOpen(false);
          undo.mutate(today);
        }}
      />

      <Confirm
        open={!!backfill}
        onOpenChange={(o) => !o && setBackfill(null)}
        title="Doplnit trénink?"
        description={backfill ? `Zapsat trénink na ${czDate(backfill)}?` : ""}
        confirmLabel="Doplnit"
        onConfirm={() => {
           const d = backfill;
           if (!d) return;
          setBackfill(null);
          setJustDone((j) => [...j, d]);
          celebrate();
          checkin.mutate(d);
          setTimeout(() => setJustDone((j) => j.filter((x) => x !== d)), 2000);
        }}
      />

      {milestone && (
        <div
          role="dialog"
          aria-label="Gratulace"
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-6 backdrop-blur"
          onClick={() => setMilestone(null)}
        >
          <div className="animate-pop rounded-3xl bg-card p-8 text-center shadow-flame">
            <Flame className="mx-auto h-16 w-16 text-flame" />
            <p className="mt-4 font-display text-5xl font-extrabold">{pluralDays(milestone)}</p>
            <p className="mt-2 text-muted-foreground">Gratuluju! Jen tak dál.</p>
            <Button className="mt-6 rounded-2xl" onClick={() => setMilestone(null)}>Díky!</Button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
