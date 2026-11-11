import { useEffect, useState } from "react";
import { Share, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canPromptInstall, isIos, isStandalone, onInstallChange, promptInstall } from "@/lib/device";

const KEY = "streakfit-install-dismissed";

export function InstallBanner() {
  const [mode, setMode] = useState<"ios" | "prompt" | null>(null);

  useEffect(() => {
    const update = () => {
      if (isStandalone() || localStorage.getItem(KEY)) return setMode(null);
      setMode(isIos() ? "ios" : canPromptInstall() ? "prompt" : null);
    };
    update();
    return onInstallChange(update);
  }, []);

  if (!mode) return null;
  const dismiss = () => {
    localStorage.setItem(KEY, "1");
    setMode(null);
  };

  return (
    <div data-testid="install-banner" className="relative mt-3 flex items-start gap-3 rounded-2xl border border-border bg-card p-3 pr-9 text-sm">
      <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-flame" />
      <div className="flex-1">
        <p className="font-semibold">Přidej si StreakFit na plochu</p>
        {mode === "ios" ? (
          <p className="mt-1 text-muted-foreground">
            Klepni na <Share className="inline h-4 w-4 align-text-bottom" /> Sdílet a pak na „Přidat na plochu“. Na iPhonu
            jen tak chodí připomínky.
          </p>
        ) : (
          <>
            <p className="mt-1 text-muted-foreground">Otevře se jako aplikace, bez lišty prohlížeče.</p>
            <Button size="sm" className="mt-2 rounded-xl" onClick={() => promptInstall().then((ok) => ok && setMode(null))}>
              Nainstalovat
            </Button>
          </>
        )}
      </div>
      <button aria-label="Zavřít" onClick={dismiss} className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
