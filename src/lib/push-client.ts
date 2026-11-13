import { supabase } from "@/integrations/supabase/client";
import { getVapidPublicKey } from "./push.functions";
import { registerAppWorker } from "./service-worker";

export const pushSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && typeof Notification !== "undefined";

const toBytes = (b64: string) => {
  const s = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export async function enablePush(): Promise<PushSubscription> {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error(perm === "denied" ? "denied" : "dismissed");
  await registerAppWorker(true);
  const reg = await navigator.serviceWorker.ready;
  const key = await getVapidPublicKey();
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) }));
  const j = sub.toJSON();
  const { error } = await supabase.from("push_subscriptions").upsert({
    endpoint: sub.endpoint,
    p256dh: j.keys?.["p256dh"] ?? "",
    auth: j.keys?.["auth"] ?? "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "Europe/Prague",
  });
  if (error) throw error;
  return sub;
}

export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
}
