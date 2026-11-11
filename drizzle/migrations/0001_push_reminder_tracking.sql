ALTER TABLE public.push_subscriptions
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Europe/Prague',
  ADD COLUMN IF NOT EXISTS last_sent_slot text;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO anon, authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;