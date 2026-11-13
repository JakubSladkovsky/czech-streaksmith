import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CloudUpload, RefreshCw, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getOfflineStore } from "@/lib/offline";
import { daysKey, settingsKey } from "@/lib/data";

export function OfflineSync() {
  const qc = useQueryClient();
  const [status, setStatus] = useState({ offline: false, pending: 0, syncing: false, error: false });
  useEffect(() => {
    try {
      const store = getOfflineStore();
      const publish = () => {
        if (store.state.loaded) {
          qc.setQueryData(daysKey, store.state.days);
          qc.setQueryData(settingsKey, store.state.settings);
        }
        setStatus({ offline: !navigator.onLine, pending: store.state.pending.length, syncing: store.syncing, error: store.error });
      };
      const sync = () => { publish(); void store.sync(); };
      const unsubscribe = store.subscribe(publish);
      sync();
      const timer = window.setInterval(sync, 30_000);
      window.addEventListener("online", sync);
      window.addEventListener("offline", publish);
      window.addEventListener("focus", sync);
      return () => {
        unsubscribe();
        clearInterval(timer);
        window.removeEventListener("online", sync);
        window.removeEventListener("offline", publish);
        window.removeEventListener("focus", sync);
      };
    } catch {
      toast.error("Místní ukládání není dostupné. Povol ukládání dat v prohlížeči; trénink zatím nelze bezpečně zapsat.");
    }
    return undefined;
  }, [qc]);
  if (!status.offline && !status.pending && !status.error) return null;
  return (
    <div role="status" data-testid="offline-status" className="mb-4 flex items-center gap-2 border-b border-border pb-3 text-sm text-muted-foreground">
      {status.offline ? <WifiOff className="h-4 w-4 shrink-0" /> : <CloudUpload className="h-4 w-4 shrink-0 text-freeze" />}
      <span className="min-w-0 flex-1">
        {status.offline ? "Bez připojení" : status.error ? "Odeslání se nepodařilo" : "Odesílám změny"}
        {status.pending > 0 && ` · ${status.pending} změn uloženo v zařízení`}
      </span>
      {!status.offline && status.error && <Button size="icon" variant="ghost" aria-label="Zkusit odeslat znovu" title="Zkusit odeslat znovu" disabled={status.syncing} onClick={() => void getOfflineStore().sync()}><RefreshCw className="h-4 w-4" /></Button>}
    </div>
  );
}