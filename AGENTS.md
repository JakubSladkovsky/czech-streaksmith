<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- All streak math lives in the pure `simulate()` in src/lib/streak.ts; stored freeze rows are derived and re-synced from it, so backfills recalculate automatically.
- Single-user app with no auth: tables use open anon policies by design.
- Reminders: a managed every-minute schedule hits /api/public/jobs/reminders; slot math is pure in src/lib/reminder-slot.ts and last_sent_slot dedupes, so a missed tick or duplicate call never double-sends.
- VAPID keys are derived from the VAPID_SEED secret (src/lib/push.server.ts) because secrets can't hold a generated EC key pair; rotating the seed invalidates all subscriptions.
- All user data edits use the durable write-ahead queue in OfflineStore; writes replay serially and stay pending until acknowledged, so offline changes survive reloads.
- Offline service workers use vite-plugin-pwa generateSW with NetworkFirst navigations and a single guarded registrar; dev/preview refuse app-shell caching to prevent stale previews.
- The generated root offline worker imports public/push-sw.js push handlers; the same registration scope preserves push subscriptions when offline support is enabled.
- Shared password gate: every content route gates via checkUnlocked in beforeLoad (redirect to /unlock); the password lives in the SITE_PASSWORD secret and the encrypted session in SESSION_SECRET (src/lib/gate.functions.ts). Data APIs stay open anon by design — the gate protects the UI entrance only.
