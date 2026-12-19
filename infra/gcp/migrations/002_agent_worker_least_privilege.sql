-- Least-privilege database role for the SAVIA background agent worker.
-- Run as a database administrator after 001_agent_tasks.sql.
-- Set the role password interactively with: \password savia_agent_worker
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'savia_agent_worker') THEN
    EXECUTE 'CREATE ROLE savia_agent_worker LOGIN';
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO savia_agent_worker;
GRANT SELECT ON TABLE public.pedagogical_lessons TO savia_agent_worker;
GRANT SELECT ON TABLE public.pedagogical_referentials TO savia_agent_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.agent_tasks TO savia_agent_worker;
GRANT USAGE, SELECT ON SEQUENCE public.agent_tasks_id_seq TO savia_agent_worker;

-- Deliberately do not grant access to users, student profiles, assessments,
-- tutoring conversations, parent/teacher messages, subscriptions or payments.
