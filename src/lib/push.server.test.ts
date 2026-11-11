// @vitest-environment node
import { describe, it, expect } from "vitest";
import { buildPushPayload } from "@block65/webcrypto-web-push";
import { getVapidKeys } from "./push.server";

describe("vapid keys", () => {
  it("derive a stable P-256 key pair that can sign a push", async () => {
    process.env["VAPID_SEED"] = "test-seed-value";
    const a = await getVapidKeys();
    const b = await getVapidKeys();
    expect(a.publicKey).toBe(b.publicKey);
    expect(Buffer.from(a.publicKey ?? "", "base64url").length).toBe(65);

    const client = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    const raw = Buffer.from(await crypto.subtle.exportKey("raw", client.publicKey)).toString("base64url");
    const payload = await buildPushPayload(
      { data: { title: "t", body: "b" } },
      { endpoint: "https://push.example.com/x", expirationTime: null, keys: { p256dh: raw, auth: Buffer.alloc(16, 1).toString("base64url") } },
      a,
    );
    expect(payload.headers.authorization).toContain(`k=${a.publicKey}`);
  });
});
