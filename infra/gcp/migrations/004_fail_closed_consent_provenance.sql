-- Fail-closed consent provenance.
-- Historical grants cannot be proven to have resulted from a parent action,
-- so they remain legacy_unknown and are not treated as active consent.
ALTER TABLE public.parental_consents
  ADD COLUMN IF NOT EXISTS consent_source TEXT NOT NULL DEFAULT 'legacy_unknown';

ALTER TABLE public.parental_consents
  ALTER COLUMN granted SET DEFAULT FALSE;

ALTER TABLE public.parent_children
  ALTER COLUMN tutor_allowed SET DEFAULT FALSE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'parental_consents_consent_source_check'
  ) THEN
    EXECUTE 'ALTER TABLE public.parental_consents
      ADD CONSTRAINT parental_consents_consent_source_check
      CHECK (consent_source IN (''legacy_unknown'', ''system_default'', ''parent_action''))';
  END IF;
END
$$;

COMMENT ON COLUMN public.parental_consents.consent_source IS
  'Only parent_action is valid evidence of explicit parental consent. Legacy and system defaults fail closed.';
