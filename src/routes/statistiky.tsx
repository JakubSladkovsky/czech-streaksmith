import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell, PageTitle } from "@/components/AppShell";
import { useStreak } from "@/lib/data";
import { pluralDays } from "@/lib/streak";
import { computeBadges } from "@/lib/badges";
import { checkUnlocked } from "@/lib/gate.functions";

export const Route = createFileRoute("/statistiky")({
  beforeLoad: async () => {
    const { unlocked } = await checkUnlocked();
    if (!unlocked) throw redirect({ to: "/unlock" });
  },
  head: () => ({
    meta: [
      { title: "Statistiky – StreakFit" },
      { name: "description", content: "Nejdelší streak, počet tréninků a přehled po měsících." },
      { property: "og:title", content: "Statistiky – StreakFit" },
      { property: "og:description", content: "Tvoje cvičení v číslech." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/statistiky" },
      { property: "og:image", content: "https://id-preview--1b7761d4-b9d3-4dd0-a8a3-6b3d0518669d.lovable.app/og-image.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://id-preview--1b7761d4-b9d3-4dd0-a8a3-6b3d0518669d.lovable.app/og-image.jpg" },
    ],
    links: [{ rel: "canonical", href: "/statistiky" }],
  }),
  component: Stats,
});

const MONTHS = ["led", "úno", "bře", "dub", "kvě", "čvn", "čvc", "srp", "zář", "říj", "lis", "pro"];

function Stats() {
  const { days, sim, isLoading } = useStreak();
  const badges = computeBadges(days, sim);
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const ks = Object.keys(days).filter((k) => k.startsWith(prefix));
    return {
      label: MONTHS[d.getMonth()],
      w: ks.filter((k) => days[k] === "workout").length,
      f: ks.filter((k) => days[k] === "freeze").length,
      total: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
    };
  });

  const cards = [
    { l: "Aktuální streak", v: pluralDays(sim.current), c: "text-flame" },
    { l: "Nejdelší streak", v: pluralDays(sim.longest), c: "text-flame" },
    { l: "Celkem odcvičeno", v: pluralDays(sim.totalWorkouts), c: "text-foreground" },
    { l: "Freezy získány / spotřebovány", v: `${sim.freezesEarned} / ${sim.freezesUsed}`, c: "text-freeze" },
  ];

  return (
    <AppShell>
      <div data-state={isLoading ? "loading" : "ready"}>
        <PageTitle>Statistiky</PageTitle>
        <div className="grid grid-cols-2 gap-3">
          {cards.map((c) => (
            <div key={c.l} className="rounded-3xl bg-card p-4">
              <p className="text-xs text-muted-foreground">{c.l}</p>
              <p className={`mt-2 font-display text-2xl font-extrabold ${c.c}`}>{c.v}</p>
            </div>
          ))}
        </div>
        <h2 className="mb-3 mt-8 font-display text-lg font-bold">
          Odznaky <span className="text-sm text-muted-foreground">{badges.filter((b) => b.earned).length}/{badges.length}</span>
        </h2>
        <div className="grid grid-cols-4 gap-2" data-testid="badges">
          {badges.map((b) => (
            <div
              key={b.id}
              title={b.desc}
              aria-label={`${b.title}: ${b.earned ? "získáno" : "zatím ne"}`}
              className={`flex flex-col items-center rounded-2xl bg-card p-2 text-center ${b.earned ? "" : "opacity-35 grayscale"}`}
            >
              <span className="text-3xl">{b.emoji}</span>
              <span className="mt-1 text-[10px] font-bold leading-tight">{b.title}</span>
              <span className="text-[9px] leading-tight text-muted-foreground">{b.desc}</span>
            </div>
          ))}
        </div>
        <h2 className="mb-3 mt-8 font-display text-lg font-bold">Posledních 12 měsíců</h2>
        <div className="rounded-3xl bg-card p-4">
          <div className="flex h-40 items-end gap-1.5">
            {months.map((m, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-muted-foreground">{m.w || ""}</span>
                <div className="flex w-full flex-col justify-end overflow-hidden rounded-md bg-empty/50" style={{ height: "100%" }}>
                  <div className="bg-freeze" style={{ height: `${(m.f / m.total) * 100}%` }} />
                  <div className="bg-flame" style={{ height: `${(m.w / m.total) * 100}%` }} />
                </div>
                <span className="text-[10px] text-muted-foreground">{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
