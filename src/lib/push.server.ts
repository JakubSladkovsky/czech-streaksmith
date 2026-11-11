import { p256 } from "@noble/curves/nist.js";
import { buildPushPayload, type VapidKeys } from "@block65/webcrypto-web-push";

const b64url = (b: Uint8Array) =>
  btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** VAPID key pair derived deterministically from the VAPID_SEED secret. */
export async function getVapidKeys(): Promise<Required<VapidKeys> & { publicKey: string }> {
  const seed = process.env["VAPID_SEED"];
  if (!seed) throw new Error("VAPID_SEED is not configured");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-512", new TextEncoder().encode(seed)));
  const sk = p256.utils.randomSecretKey(hash.slice(0, 48));
  return {
    subject: "mailto:noreply@streakfit.app",
    publicKey: b64url(p256.getPublicKey(sk, false)),
    privateKey: b64url(sk),
  };
}

export interface StoredSub {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** Sends an encrypted push; returns the push service HTTP status. */
export async function sendPush(sub: StoredSub, data: { title: string; body: string }): Promise<number> {
  const vapid = await getVapidKeys();
  const payload = await buildPushPayload(
    { data, options: { ttl: 3600, urgency: "normal", topic: "reminder" } },
    { endpoint: sub.endpoint, expirationTime: null, keys: { p256dh: sub.p256dh, auth: sub.auth } },
    vapid,
  );
  const res = await fetch(sub.endpoint, payload);
  return res.status;
}
