-- SAVIA durable background-agent task queue.
-- Apply once to the target Cloud SQL database before deploying worker.ts.
CREATE TABLE IF NOT EXISTS agent_tasks (
  id SERIAL PRIMARY KEY,
  dedupe_key TEXT NOT NULL,
  task_type TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  available_at TIMESTAMP NOT NULL DEFAULT NOW(),
  lease_expires_at TIMESTAMP NULL,
  locked_by TEXT NULL,
  last_error TEXT NULL,
  result_json JSONB NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT agent_tasks_status_check CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  CONSTRAINT agent_tasks_attempts_check CHECK (attempts >= 0 AND max_attempts > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS agent_tasks_dedupe_key_unique
  ON agent_tasks (dedupe_key);

CREATE INDEX IF NOT EXISTS agent_tasks_claim_idx
  ON agent_tasks (status, available_at, lease_expires_at, id);

COMMENT ON TABLE agent_tasks IS
  'Durable SAVIA background-agent queue. Payloads must never contain learner-identifiable or sensitive personal data.';
