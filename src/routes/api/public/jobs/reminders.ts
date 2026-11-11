import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { dueSlot, localNow, reminderMessage, reminderTimes } from "@/lib/reminder-slot";
import { simulate, type DayMap, type DayType } from "@/lib/streak";

export const Route = createFileRoute("/api/public/jobs/reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendPush } = await import("@/lib/push.server");

        const { data: subs, error } = await supabaseAdmin
          .from("push_subscriptions")
          .select("endpoint,p256dh,auth,timezone,last_sent_slot");
        if (error) return Response.json({ error: error.message }, { status: 500 });
        if (!subs?.length) return Response.json({ sent: 0 });

        const [{ data: settings }, { data: rows }] = await Promise.all([
          supabaseAdmin.from("settings").select("notify_start,notify_interval_hours").eq("id", 1).maybeSingle(),
          supabaseAdmin.from("days").select("date,type").limit(5000),
        ]);
        const times = reminderTimes(settings?.notify_start ?? "18:00", settings?.notify_interval_hours ?? 2);
        const days: DayMap = {};
        for (const r of rows ?? []) days[r.date] = r.type as DayType;

        let sent = 0;
        const now = new Date();
        for (const s of subs) {
          const local = localNow(now, s.timezone);
          const slot = dueSlot(times, local, s.last_sent_slot);
          if (!slot) continue;
          await supabaseAdmin.from("push_subscriptions").update({ last_sent_slot: slot }).eq("endpoint", s.endpoint);
          if (days[local.date] === "workout") continue;
          try {
            const status = await sendPush(s, reminderMessage(simulate(days, local.date).current));
            if (status === 404 || status === 410)
              await supabaseAdmin.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
            else if (status < 300) sent++;
            else console.error("push failed", status);
          } catch (e) {
            console.error("push error", e);
          }
        }
        return Response.json({ sent });
      },
    },
  },
});
