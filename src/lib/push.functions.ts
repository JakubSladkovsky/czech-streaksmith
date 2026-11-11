import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getVapidPublicKey = createServerFn({ method: "GET" }).handler(async () => {
  const { getVapidKeys } = await import("./push.server");
  return (await getVapidKeys()).publicKey;
});

export const sendTestPush = createServerFn({ method: "POST" })
  .inputValidator(z.object({ endpoint: z.string().url().max(2000) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendPush } = await import("./push.server");
    const { data: sub } = await supabaseAdmin
      .from("push_subscriptions")
      .select("endpoint,p256dh,auth")
      .eq("endpoint", data.endpoint)
      .maybeSingle();
    if (!sub) return { ok: false, status: 404 };
    const status = await sendPush(sub, { title: "StreakFit", body: "Zkušební připomínka funguje 🔥" });
    return { ok: status >= 200 && status < 300, status };
  });
