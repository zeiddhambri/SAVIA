-- Enforce one family code per child and one family-child record per student account.
-- Stop rather than silently choose a winner if historical duplicates exist.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.parent_children
    WHERE family_link_code <> ''
    GROUP BY family_link_code
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate family_link_code values exist; reconcile them before applying migration 005.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.parent_children
    WHERE linked_student_user_id IS NOT NULL
    GROUP BY linked_student_user_id
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'A student account is linked to multiple family records; reconcile before applying migration 005.';
  END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS parent_children_family_link_code_unique
  ON public.parent_children (family_link_code)
  WHERE family_link_code <> '';

CREATE UNIQUE INDEX IF NOT EXISTS parent_children_linked_student_user_id_unique
  ON public.parent_children (linked_student_user_id)
  WHERE linked_student_user_id IS NOT NULL;
