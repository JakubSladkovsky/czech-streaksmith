// Push-only service worker for StreakFit reminders. The empty fetch listener is required
// for PWA installability (Chrome fires beforeinstallprompt only with a fetch handler);
// it does nothing, so the SW still never caches the app shell.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("fetch", () => {});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = { title: "StreakFit", body: "Nezapomeň dnes na trénink 🔥" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (_) {}
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "streakfit-reminder",
      data: { url: "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = all.find((c) => new URL(c.url).origin === self.location.origin);
      if (existing) return existing.focus();
      return self.clients.openWindow("/");
    })(),
  );
});
