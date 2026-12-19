-- Versioned official-source provenance for French curriculum referentials.
ALTER TABLE public.pedagogical_referentials
  ADD COLUMN IF NOT EXISTS source_authority TEXT NOT NULL DEFAULT 'Ministère de l’Éducation nationale',
  ADD COLUMN IF NOT EXISTS source_published_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS effective_from_school_year TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS effective_to_school_year TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS supersedes_code TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verified_by_user_id INTEGER NULL REFERENCES public.users(id),
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'pedagogical_referentials_verification_status_check'
  ) THEN
    EXECUTE 'ALTER TABLE public.pedagogical_referentials
      ADD CONSTRAINT pedagogical_referentials_verification_status_check
      CHECK (verification_status IN (''unverified'', ''source_verified'', ''pedagogically_reviewed''))';
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS pedagogical_referentials_effective_idx
  ON public.pedagogical_referentials (active, effective_from_school_year, effective_to_school_year);
