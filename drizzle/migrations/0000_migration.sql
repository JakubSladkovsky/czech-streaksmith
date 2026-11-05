CREATE TABLE public.days (
  date text PRIMARY KEY CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
  type text NOT NULL CHECK (type IN ('workout','freeze')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.days TO anon, authenticated;
GRANT ALL ON public.days TO service_role;
ALTER TABLE public.days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "single user all" ON public.days FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  notify_start text NOT NULL DEFAULT '18:00',
  notify_interval_hours int NOT NULL DEFAULT 2 CHECK (notify_interval_hours BETWEEN 1 AND 6)
);
INSERT INTO public.settings (id) VALUES (1);
GRANT SELECT, INSERT, UPDATE ON public.settings TO anon, authenticated;
GRANT ALL ON public.settings TO service_role;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "single user all" ON public.settings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.push_subscriptions (
  endpoint text PRIMARY KEY,
  p256dh text NOT NULL,
  auth text NOT NULL,
  tz_offset_minutes int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO anon, authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "single user all" ON public.push_subscriptions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);