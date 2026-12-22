-- Tabel pelacakan metrik real (Tayangan Peta & Klik WhatsApp) per titik pakan / lokasi
CREATE TABLE IF NOT EXISTS public.feed_metrics (
  feed_id TEXT PRIMARY KEY,
  views_count INTEGER NOT NULL DEFAULT 0,
  whatsapp_leads INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.feed_metrics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read feed_metrics" ON public.feed_metrics;
CREATE POLICY "Public read feed_metrics"
  ON public.feed_metrics
  FOR SELECT
  USING (true);
