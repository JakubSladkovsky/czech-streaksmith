export function refuseOfflineWorker(production: boolean, hostname: string, iframe: boolean, search: string) {
  const host = hostname.toLowerCase();
  const platform = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const label = host.split(".")[0] ?? "";
  return !production || iframe || new URLSearchParams(search).get("sw") === "off"
    || (platform && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label)))
    || /(^|\.)(lovableproject\.com|lovableproject-dev\.com|beta\.lovable\.dev)$/.test(host);
}

/** Single registrar for both offline and push, preserving the existing root push subscription. */
export async function registerAppWorker(pushOnly = false): Promise<ServiceWorkerRegistration | undefined> {
  if (!("serviceWorker" in navigator)) return;
  const refused = refuseOfflineWorker(import.meta.env.PROD, window.location.hostname, window.self !== window.top, window.location.search);
  if (refused) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter((r) => [r.active, r.waiting, r.installing].some((w) => w && new URL(w.scriptURL).pathname === "/sw.js")).map((r) => r.unregister()));
    if (!pushOnly) return;
  }
  const registration = await navigator.serviceWorker.register(refused ? "/push-sw.js" : "/sw.js", { scope: "/", updateViaCache: "none" });
  if (!refused) {
    // The first navigation precedes activation. Warm all four public pages so
    // reopening offline works without requiring a second online visit.
    void navigator.serviceWorker.ready.then(async () => {
      const cache = await caches.open("streakfit-pages-v1");
      await Promise.allSettled(["/", "/kalendar", "/statistiky", "/nastaveni"].map(async (path) => {
        const response = await fetch(path, { credentials: "same-origin" });
        if (response.ok && !response.redirected && response.headers.get("content-type")?.includes("text/html")) {
          await cache.put(path, response);
        }
      }));
    }).catch(() => {});
  }
  return registration;
}