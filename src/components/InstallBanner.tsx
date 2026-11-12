import { useEffect, useState } from "react";
import { ExternalLink, Share, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canPromptInstall, inIframe, isIos, isStandalone, onInstallChange, promptInstall } from "@/lib/device";

const KEY = "streakfit-install-dismissed";

type Mode = "ios" | "prompt" | "iframe" | "manual";

export function InstallBanner() {
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    const update = () => {
      if (isStandalone() || localStorage.getItem(KEY)) return setMode(null);
      if (isIos()) return setMode("ios");
      if (canPromptInstall()) return setMode("prompt");
      // The editor preview runs in an iframe where install prompts never fire.
      if (inIframe()) return setMode("iframe");
      setMode("manual");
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
        {mode === "ios" && (
          <p className="mt-1 text-muted-foreground">
            Klepni na <Share className="inline h-4 w-4 align-text-bottom" /> Sdílet a pak na „Přidat na plochu“. Na iPhonu
            jen tak chodí připomínky.
          </p>
        )}
        {mode === "prompt" && (
          <>
            <p className="mt-1 text-muted-foreground">Otevře se jako aplikace, bez lišty prohlížeče.</p>
            <Button size="sm" className="mt-2 rounded-xl" onClick={() => promptInstall().then((ok) => ok && setMode(null))}>
              Nainstalovat
            </Button>
          </>
        )}
        {mode === "iframe" && (
          <p className="mt-1 text-muted-foreground">
            V náhledu editoru instalace nejde. Otevři aplikaci v novém okně prohlížeče{" "}
            <ExternalLink className="inline h-4 w-4 align-text-bottom" /> a banner se objeví tam.
          </p>
        )}
        {mode === "manual" && (
          <p className="mt-1 text-muted-foreground">
            V Chrome na Androidu klepni na ⋮ menu a pak na „Přidat na plochu“ nebo „Nainstalovat aplikaci“.
          </p>
        )}
      </div>
      <button aria-label="Zavřít" onClick={dismiss} className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
