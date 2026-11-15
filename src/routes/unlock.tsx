import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Flame, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { unlockSite } from "@/lib/gate.functions";

export const Route = createFileRoute("/unlock")({
  head: () => ({
    meta: [
      { title: "Odemknout – StreakFit" },
      { name: "description", content: "Soukromá aplikace chráněná heslem." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Unlock,
});

function Unlock() {
  const router = useRouter();
  const unlock = useServerFn(unlockSite);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(false);
    try {
      const password = new FormData(e.currentTarget).get("password") as string;
      const { ok } = await unlock({ data: { password } });
      if (ok) {
        await router.navigate({ to: "/" });
        return;
      }
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-flame/15">
          <Flame className="h-7 w-7 text-flame" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-foreground">StreakFit</h1>
        <p className="mt-1 text-sm text-muted-foreground">Soukromá aplikace. Zadej heslo pro vstup.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              autoFocus
              placeholder="Heslo"
              className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3 text-foreground outline-none placeholder:text-muted-foreground focus:border-flame"
            />
          </div>
          {error && <p className="text-sm text-destructive">Špatné heslo, zkus to znovu.</p>}
          <Button type="submit" disabled={busy} className="w-full rounded-xl">
            {busy ? "Ověřuji…" : "Vstoupit"}
          </Button>
        </form>
      </div>
    </div>
  );
}
