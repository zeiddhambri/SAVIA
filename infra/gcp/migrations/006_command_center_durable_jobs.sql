-- Durable Command Center queue for a separately deployed worker.
-- This migration is additive; it does not alter existing mission/audit records.
CREATE TABLE IF NOT EXISTS public.command_center_jobs (
  id TEXT PRIMARY KEY,
  mission_id TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  requested_by_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  team TEXT NOT NULL CHECK (team IN ('BUILD', 'INTELLIGENCE')),
  agent_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  grade_code TEXT NOT NULL DEFAULT 'CP',
  subject_code TEXT NOT NULL DEFAULT 'all',
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'completed', 'dead_letter', 'cancelled')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts BETWEEN 1 AND 10),
  available_at TIMESTAMP NOT NULL DEFAULT NOW(),
  lease_token TEXT,
  leased_by TEXT,
  lease_expires_at TIMESTAMP,
  last_error TEXT,
  result_json JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  cancelled_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS command_center_jobs_ready_idx
  ON public.command_center_jobs (status, available_at, created_at);

CREATE INDEX IF NOT EXISTS command_center_jobs_lease_idx
  ON public.command_center_jobs (status, lease_expires_at);

COMMENT ON TABLE public.command_center_jobs IS
  'Durable, idempotent Command Center queue with worker leases, bounded retries and dead-letter state.';
