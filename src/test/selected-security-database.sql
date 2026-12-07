-- Run against the app database inside a rolled-back transaction.
BEGIN;
DO $$
DECLARE
  owner_id uuid := gen_random_uuid();
  other_id uuid := gen_random_uuid();
  submission_id uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.game_submissions (id,title,kind,file_path,submitted_by)
    VALUES (submission_id,'Security ownership test','file',owner_id::text || '/game.html',owner_id);
  BEGIN
    INSERT INTO public.game_submissions (title,kind,file_path,submitted_by)
      VALUES ('Invalid ownership test','file',other_id::text || '/game.html',owner_id);
    RAISE EXCEPTION 'TEST FAILED: cross-owner insert succeeded';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Game files must belong to the submitter' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.game_submissions SET file_path = other_id::text || '/game.html' WHERE id = submission_id;
    RAISE EXCEPTION 'TEST FAILED: cross-owner update succeeded';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Game files must belong to the submitter' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.game_submissions SET submitted_by = other_id, file_path = other_id::text || '/game.html' WHERE id = submission_id;
    RAISE EXCEPTION 'TEST FAILED: ownership transfer succeeded';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Submission ownership cannot be changed' THEN RAISE; END IF;
  END;
  IF has_function_privilege('anon','public.has_role(uuid,public.app_role)','EXECUTE') THEN
    RAISE EXCEPTION 'TEST FAILED: guests can check roles';
  END IF;
  IF NOT has_function_privilege('authenticated','public.has_role(uuid,public.app_role)','EXECUTE') THEN
    RAISE EXCEPTION 'TEST FAILED: members cannot check their roles';
  END IF;
  PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
  PERFORM set_config('request.jwt.claim.role','authenticated',true);
  -- Compare against a real existing administrator, without disclosing identity.
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role='admin' AND user_id <> owner_id
    AND public.has_role(user_id,'admin') IS TRUE) THEN
    RAISE EXCEPTION 'TEST FAILED: caller can enumerate another administrator';
  END IF;
END;
$$;
ROLLBACK;