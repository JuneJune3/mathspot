ALTER TABLE public.chat_rooms
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true;

DROP POLICY IF EXISTS "Signed-in users can read rooms" ON public.chat_rooms;
CREATE POLICY "Public or owned rooms are readable"
  ON public.chat_rooms FOR SELECT
  TO authenticated
  USING (is_public OR created_by = auth.uid());

DROP POLICY IF EXISTS "Signed-in users can read messages" ON public.chat_messages;
CREATE POLICY "Messages in accessible rooms are readable"
  ON public.chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_rooms AS room
      WHERE room.id = chat_messages.room_id
        AND (room.is_public OR room.created_by = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users post their own messages" ON public.chat_messages;
CREATE POLICY "Users post their own messages"
  ON public.chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.chat_rooms AS room
      WHERE room.id = chat_messages.room_id
        AND (room.is_public OR room.created_by = auth.uid())
    )
  );

DROP POLICY IF EXISTS "call_rooms: members can see rooms" ON public.call_rooms;
CREATE POLICY "call_rooms: hosts can see their rooms"
  ON public.call_rooms FOR SELECT
  TO authenticated
  USING (host_id = auth.uid());

DROP POLICY IF EXISTS "call_rooms: members can refresh presence" ON public.call_rooms;
CREATE POLICY "call_rooms: hosts can refresh presence"
  ON public.call_rooms FOR UPDATE
  TO authenticated
  USING (host_id = auth.uid())
  WITH CHECK (host_id = auth.uid());