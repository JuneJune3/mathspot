ALTER TABLE public.chat_rooms ADD COLUMN join_code text;

CREATE UNIQUE INDEX chat_rooms_join_code_unique ON public.chat_rooms (join_code) WHERE join_code IS NOT NULL;
ALTER TABLE public.chat_rooms ADD CONSTRAINT chat_rooms_join_code_valid CHECK ((is_public AND join_code IS NULL) OR (NOT is_public AND join_code ~ '^[A-Z0-9]{6}$'));

CREATE TABLE public.chat_room_members (
  room_id uuid NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);
GRANT SELECT ON public.chat_room_members TO authenticated;
GRANT ALL ON public.chat_room_members TO service_role;
ALTER TABLE public.chat_room_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can read their own room memberships" ON public.chat_room_members FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.create_chat_room(_name text, _is_public boolean)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
  code text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF length(trim(_name)) < 1 OR length(trim(_name)) > 40 THEN RAISE EXCEPTION 'Room name must be 1 to 40 characters'; END IF;
  IF _is_public THEN
    INSERT INTO public.chat_rooms (name, created_by, is_public, join_code) VALUES (trim(_name), auth.uid(), true, NULL) RETURNING id INTO new_id;
  ELSE
    LOOP
      code := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 6));
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.chat_rooms WHERE join_code = code);
    END LOOP;
    INSERT INTO public.chat_rooms (name, created_by, is_public, join_code) VALUES (trim(_name), auth.uid(), false, code) RETURNING id INTO new_id;
    INSERT INTO public.chat_room_members (room_id, user_id) VALUES (new_id, auth.uid());
  END IF;
  RETURN new_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_chat_room(text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_chat_room(text, boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.join_chat_room(_join_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT id INTO target_id FROM public.chat_rooms WHERE is_public = false AND join_code = upper(trim(_join_code));
  IF target_id IS NULL THEN RETURN NULL; END IF;
  INSERT INTO public.chat_room_members (room_id, user_id) VALUES (target_id, auth.uid()) ON CONFLICT DO NOTHING;
  RETURN target_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.join_chat_room(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.join_chat_room(text) TO authenticated, service_role;

DROP POLICY "Public or owned rooms are readable" ON public.chat_rooms;
DROP POLICY "Signed-in users can create rooms" ON public.chat_rooms;
DROP POLICY "Room owners can delete their rooms" ON public.chat_rooms;
DROP POLICY "Users post their own messages" ON public.chat_messages;
DROP POLICY "Users delete their own messages" ON public.chat_messages;
DROP POLICY "Messages in accessible rooms are readable" ON public.chat_messages;

CREATE POLICY "Public joined or owned rooms are readable" ON public.chat_rooms FOR SELECT TO authenticated USING (
  is_public OR created_by = auth.uid() OR EXISTS (
    SELECT 1 FROM public.chat_room_members member WHERE member.room_id = id AND member.user_id = auth.uid()
  )
);
CREATE POLICY "Signed-in users can create rooms" ON public.chat_rooms FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Owners and public chat admins can delete rooms" ON public.chat_rooms FOR DELETE TO authenticated USING (
  auth.uid() = created_by OR (is_public AND public.has_role(auth.uid(), 'admin'))
);
CREATE POLICY "Messages in accessible rooms are readable" ON public.chat_messages FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.chat_rooms room WHERE room.id = room_id AND (
      room.is_public OR room.created_by = auth.uid() OR EXISTS (
        SELECT 1 FROM public.chat_room_members member WHERE member.room_id = room.id AND member.user_id = auth.uid()
      )
    )
  )
);
CREATE POLICY "Users post their own messages" ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = user_id AND EXISTS (
    SELECT 1 FROM public.chat_rooms room WHERE room.id = room_id AND (
      room.is_public OR room.created_by = auth.uid() OR EXISTS (
        SELECT 1 FROM public.chat_room_members member WHERE member.room_id = room.id AND member.user_id = auth.uid()
      )
    )
  )
);
CREATE POLICY "Users and public chat admins can delete messages" ON public.chat_messages FOR DELETE TO authenticated USING (
  auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.chat_rooms room WHERE room.id = room_id AND room.is_public AND public.has_role(auth.uid(), 'admin')
  )
);

CREATE TABLE public.blocker_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id text NOT NULL,
  works boolean NOT NULL,
  reporter_key uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (blocker_id, reporter_key)
);
GRANT SELECT, INSERT ON public.blocker_reports TO anon, authenticated;
GRANT ALL ON public.blocker_reports TO service_role;
ALTER TABLE public.blocker_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Blocker compatibility reports are readable" ON public.blocker_reports FOR SELECT TO anon, authenticated USING (blocker_id ~ '^[a-z0-9-]{2,40}$');
CREATE POLICY "Visitors can leave validated blocker reports" ON public.blocker_reports FOR INSERT TO anon, authenticated WITH CHECK (blocker_id ~ '^[a-z0-9-]{2,40}$');
CREATE INDEX blocker_reports_created_at_idx ON public.blocker_reports (created_at);