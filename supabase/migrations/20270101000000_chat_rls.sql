-- Chat, notifications, contacts and profiles: per-user Row Level Security for amogadsdevsupabase.
-- Browser calls run as the logged-in user via a server-signed token (sub = profiles.id → auth.uid()).
-- Safe to re-run.
BEGIN;

-- 1. RLS on for every public table (no policy = no browser access)
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;

-- 2. Membership helper (SECURITY DEFINER avoids RLS recursion on conversation_members)
CREATE OR REPLACE FUNCTION public.is_conversation_member(p_conversation_id uuid, p_user_id uuid DEFAULT auth.uid())
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.conversation_members m
                 WHERE m.conversation_id = p_conversation_id AND m.user_id = p_user_id)
$$;
REVOKE ALL ON FUNCTION public.is_conversation_member(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_member(uuid, uuid) TO authenticated;

-- 3. Indexes used by the policies
CREATE INDEX IF NOT EXISTS conversation_members_conv_user_idx ON public.conversation_members (conversation_id, user_id);
CREATE INDEX IF NOT EXISTS conversation_members_user_idx      ON public.conversation_members (user_id);
CREATE INDEX IF NOT EXISTS chat_messages_owner_conv_idx       ON public.chat_messages (owner_user_id, conversation_id);
CREATE INDEX IF NOT EXISTS notifications_user_idx             ON public.notifications (user_id);
CREATE INDEX IF NOT EXISTS contacts_owner_idx                 ON public.contacts (owner_id);

-- 4. conversations: see/update ones you're in; create as yourself; delete your own
DROP POLICY IF EXISTS conv_select ON public.conversations;
DROP POLICY IF EXISTS conv_insert ON public.conversations;
DROP POLICY IF EXISTS conv_update ON public.conversations;
DROP POLICY IF EXISTS conv_delete ON public.conversations;
CREATE POLICY conv_select ON public.conversations FOR SELECT TO authenticated
  USING (created_by = (SELECT auth.uid()) OR public.is_conversation_member(id));
CREATE POLICY conv_insert ON public.conversations FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()));
CREATE POLICY conv_update ON public.conversations FOR UPDATE TO authenticated
  USING (public.is_conversation_member(id)) WITH CHECK (public.is_conversation_member(id));
CREATE POLICY conv_delete ON public.conversations FOR DELETE TO authenticated
  USING (created_by = (SELECT auth.uid()));

-- 5. conversation_members: members (and the creator) see members; creator adds; you update/leave your own row
DROP POLICY IF EXISTS cm_select ON public.conversation_members;
DROP POLICY IF EXISTS cm_insert ON public.conversation_members;
DROP POLICY IF EXISTS cm_update ON public.conversation_members;
DROP POLICY IF EXISTS cm_delete ON public.conversation_members;
CREATE POLICY cm_select ON public.conversation_members FOR SELECT TO authenticated
  USING (public.is_conversation_member(conversation_id)
         OR EXISTS (SELECT 1 FROM public.conversations c
                    WHERE c.id = conversation_id AND c.created_by = (SELECT auth.uid())));
CREATE POLICY cm_insert ON public.conversation_members FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.conversations c
                      WHERE c.id = conversation_id AND c.created_by = (SELECT auth.uid())));
CREATE POLICY cm_update ON public.conversation_members FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY cm_delete ON public.conversation_members FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 6. chat_messages: each user owns their copy; sender writes one copy per member
DROP POLICY IF EXISTS msg_select ON public.chat_messages;
DROP POLICY IF EXISTS msg_insert ON public.chat_messages;
DROP POLICY IF EXISTS msg_update ON public.chat_messages;
DROP POLICY IF EXISTS msg_delete ON public.chat_messages;
CREATE POLICY msg_select ON public.chat_messages FOR SELECT TO authenticated
  USING (owner_user_id = (SELECT auth.uid()));
CREATE POLICY msg_insert ON public.chat_messages FOR INSERT TO authenticated
  WITH CHECK (sender_user_id = (SELECT auth.uid())
              AND public.is_conversation_member(conversation_id)
              AND public.is_conversation_member(conversation_id, owner_user_id));
CREATE POLICY msg_update ON public.chat_messages FOR UPDATE TO authenticated
  USING (owner_user_id = (SELECT auth.uid())) WITH CHECK (owner_user_id = (SELECT auth.uid()));
CREATE POLICY msg_delete ON public.chat_messages FOR DELETE TO authenticated
  USING (owner_user_id = (SELECT auth.uid()));

-- 7. notifications: your own; send only as yourself
DROP POLICY IF EXISTS notif_select ON public.notifications;
DROP POLICY IF EXISTS notif_insert ON public.notifications;
DROP POLICY IF EXISTS notif_update ON public.notifications;
DROP POLICY IF EXISTS notif_delete ON public.notifications;
CREATE POLICY notif_select ON public.notifications FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY notif_insert ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (sender_id = (SELECT auth.uid()));
CREATE POLICY notif_update ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY notif_delete ON public.notifications FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 8. contacts: owner only
DROP POLICY IF EXISTS contacts_owner_all ON public.contacts;
CREATE POLICY contacts_owner_all ON public.contacts FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));

-- 9. profiles: logged-in users read safe columns of everyone; update only their own row
--    Private (never readable from the browser): password, retype_password, user_otp, mobile, fcm_token, …
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, name, user_name, prefix_title, first_name, last_name, email, user_email,
              avatar, avatar_url, profile_pic_url, icon, status, user_status, online, offline, last_seen,
              company, company_name, designation, department, branch, business_role_title,
              business_name, business_uuid, description, created_at, updated_at)
  ON public.profiles TO authenticated;
GRANT UPDATE (name, avatar, company, mobile, fcm_token, status, online, offline, last_seen, updated_at)
  ON public.profiles TO authenticated;
DROP POLICY IF EXISTS prof_select ON public.profiles;
DROP POLICY IF EXISTS prof_update ON public.profiles;
CREATE POLICY prof_select ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY prof_update ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

COMMIT;