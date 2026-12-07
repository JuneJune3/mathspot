CREATE OR REPLACE FUNCTION public.guard_game_file_ownership()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.file_path IS NOT NULL AND (
    split_part(NEW.file_path, '/', 1) <> NEW.submitted_by::text
    OR array_length(string_to_array(NEW.file_path, '/'), 1) <> 2
    OR split_part(NEW.file_path, '/', 2) !~ '^[A-Za-z0-9._-]+$'
    OR split_part(NEW.file_path, '/', 2) IN ('.', '..')
  ) THEN
    RAISE EXCEPTION 'Game files must belong to the submitter';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.submitted_by IS DISTINCT FROM OLD.submitted_by THEN
    RAISE EXCEPTION 'Submission ownership cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER game_submissions_file_ownership
BEFORE INSERT OR UPDATE ON public.game_submissions
FOR EACH ROW EXECUTE FUNCTION public.guard_game_file_ownership();

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (auth.uid() = _user_id OR auth.role() = 'service_role')
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE roles && ARRAY['public', 'anon']::name[]
      AND concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\('
  ) THEN
    RAISE EXCEPTION 'Role policies must be restricted to authenticated users';
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;