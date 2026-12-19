-- Lightweight worker heartbeat registry for operational visibility.
CREATE TABLE IF NOT EXISTS public.command_center_workers (
  worker_id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'stopped')),
  version TEXT NOT NULL DEFAULT 'unknown',
  started_at TIMESTAMP NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS command_center_workers_last_seen_idx
  ON public.command_center_workers (status, last_seen_at DESC);

COMMENT ON TABLE public.command_center_workers IS
  'Worker instance heartbeats; instances are considered online only while their last_seen_at is fresh.';
