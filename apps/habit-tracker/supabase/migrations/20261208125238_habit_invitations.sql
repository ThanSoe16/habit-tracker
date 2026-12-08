BEGIN;

CREATE TABLE public.habit_announcements (
  id uuid PRIMARY KEY,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  description text NOT NULL CHECK (length(btrim(description)) BETWEEN 1 AND 3000),
  habit_kind text NOT NULL CHECK (habit_kind IN ('build', 'quit')),
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly')),
  repeat_days integer[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (repeat_days <@ ARRAY[0,1,2,3,4,5,6] AND array_position(repeat_days, NULL) IS NULL),
  CHECK ((frequency = 'daily' AND cardinality(repeat_days) = 0)
    OR (frequency = 'weekly' AND cardinality(repeat_days) BETWEEN 1 AND 7))
);
CREATE TABLE public.habit_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id uuid NOT NULL REFERENCES public.habit_announcements(id),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  habit_id text,
  read_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (announcement_id, user_id),
  CHECK ((status = 'pending' AND habit_id IS NULL AND responded_at IS NULL)
    OR (status = 'accepted' AND habit_id IS NOT NULL AND responded_at IS NOT NULL)
    OR (status = 'rejected' AND habit_id IS NULL AND responded_at IS NOT NULL))
);
CREATE INDEX habit_invitations_user_created_idx ON public.habit_invitations(user_id, created_at DESC, id DESC);
CREATE INDEX habit_invitations_unread_idx ON public.habit_invitations(user_id) WHERE read_at IS NULL;
CREATE INDEX habit_announcements_created_idx ON public.habit_announcements(created_at DESC, id DESC);
ALTER TABLE public.habit_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.habit_announcements, public.habit_invitations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.habit_announcements, public.habit_invitations TO authenticated;
CREATE POLICY recipient_reads_invitation ON public.habit_invitations FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.account_is_active()));
CREATE POLICY recipient_reads_announcement ON public.habit_announcements FOR SELECT TO authenticated
  USING ((SELECT public.account_is_active()) AND (public.is_portal_admin() OR EXISTS (
    SELECT 1 FROM public.habit_invitations i WHERE i.announcement_id = habit_announcements.id
      AND i.user_id = (SELECT auth.uid())
  )));

-- Privileged implementations live outside the exposed schema. Public invoker
-- wrappers expose only these operations; clients receive no table write grants.
CREATE SCHEMA IF NOT EXISTS portal_private;
REVOKE ALL ON SCHEMA portal_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA portal_private TO authenticated;

CREATE FUNCTION portal_private.publish_habit(p_id uuid, p_name text, p_description text,
  p_habit_kind text, p_frequency text, p_repeat_days integer[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE saved public.habit_announcements; recipients integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_portal_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;
  -- The caller's stable request ID makes a retry after a lost response safe.
  INSERT INTO public.habit_announcements(id,created_by,name,description,habit_kind,frequency,repeat_days)
    VALUES (p_id,auth.uid(),btrim(p_name),btrim(p_description),p_habit_kind,p_frequency,p_repeat_days)
    ON CONFLICT (id) DO NOTHING RETURNING * INTO saved;
  IF NOT FOUND THEN
    SELECT * INTO saved FROM public.habit_announcements WHERE id = p_id;
    IF saved.created_by IS DISTINCT FROM auth.uid() OR saved.name IS DISTINCT FROM btrim(p_name)
      OR saved.description IS DISTINCT FROM btrim(p_description)
      OR saved.habit_kind IS DISTINCT FROM p_habit_kind OR saved.frequency IS DISTINCT FROM p_frequency
      OR saved.repeat_days IS DISTINCT FROM p_repeat_days THEN
      RAISE EXCEPTION 'Request conflict' USING ERRCODE = '22023';
    END IF;
  ELSE
    -- Snapshot all existing accounts, including accounts currently blocked. Their
    -- inbox remains inaccessible while blocked and is available after unblocking.
    INSERT INTO public.habit_invitations(announcement_id,user_id)
      SELECT saved.id,id FROM auth.users;
  END IF;
  SELECT count(*) INTO recipients FROM public.habit_invitations WHERE announcement_id = saved.id;
  RETURN to_jsonb(saved) || jsonb_build_object('recipients',recipients);
END $$;

CREATE FUNCTION public.publish_habit(p_id uuid, p_name text, p_description text,
  p_habit_kind text, p_frequency text, p_repeat_days integer[]) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
  SELECT portal_private.publish_habit(p_id,p_name,p_description,p_habit_kind,p_frequency,p_repeat_days);
$$;

CREATE FUNCTION portal_private.respond_habit_invitation(p_id uuid, p_decision text, p_start_date date)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE invitation public.habit_invitations; announcement public.habit_announcements; saved_habit text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.account_is_active() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('accepted','rejected') OR p_start_date IS NULL THEN
    RAISE EXCEPTION 'Invalid response' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO invitation FROM public.habit_invitations
    WHERE id = p_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unavailable' USING ERRCODE = '42501'; END IF;
  IF invitation.status <> 'pending' THEN
    IF invitation.status <> p_decision THEN
      RAISE EXCEPTION 'Already answered' USING ERRCODE = '22023';
    END IF;
    RETURN to_jsonb(invitation);
  END IF;
  IF p_decision = 'accepted' THEN
    SELECT * INTO STRICT announcement FROM public.habit_announcements WHERE id = invitation.announcement_id;
    saved_habit := gen_random_uuid()::text;
    INSERT INTO public.habits(id,user_id,name,habit_kind,frequency,repeat_days,color,emoji,
      type,unit_type,start_date,created_at,history,streak,sort_order)
      VALUES (saved_habit,auth.uid(),announcement.name,announcement.habit_kind,announcement.frequency,
        CASE WHEN announcement.frequency='daily' THEN '[0,1,2,3,4,5,6]'::jsonb
          ELSE to_jsonb(announcement.repeat_days) END,'#6366F1','✨','habit','simple',p_start_date::text,
        to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        '{}',0,(SELECT coalesce(max(sort_order),-1)+1 FROM public.habits WHERE user_id=auth.uid()));
  END IF;
  UPDATE public.habit_invitations SET status = p_decision, habit_id = saved_habit,
    read_at = coalesce(read_at,now()), responded_at = now()
    WHERE id = invitation.id RETURNING * INTO invitation;
  RETURN to_jsonb(invitation);
END $$;
CREATE FUNCTION public.respond_habit_invitation(p_id uuid, p_decision text, p_start_date date)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
  SELECT portal_private.respond_habit_invitation(p_id,p_decision,p_start_date);
$$;

CREATE FUNCTION portal_private.read_habit_invitation(p_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE invitation public.habit_invitations;
BEGIN
  IF auth.uid() IS NULL OR NOT public.account_is_active() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;
  UPDATE public.habit_invitations SET read_at = coalesce(read_at,now())
    WHERE id=p_id AND user_id=auth.uid() RETURNING * INTO invitation;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unavailable' USING ERRCODE = '42501'; END IF;
  RETURN to_jsonb(invitation);
END $$;
CREATE FUNCTION public.read_habit_invitation(p_id uuid) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
  SELECT portal_private.read_habit_invitation(p_id);
$$;

REVOKE ALL ON FUNCTION portal_private.publish_habit(uuid,text,text,text,text,integer[]),
  public.publish_habit(uuid,text,text,text,text,integer[]),
  portal_private.respond_habit_invitation(uuid,text,date), public.respond_habit_invitation(uuid,text,date),
  portal_private.read_habit_invitation(uuid), public.read_habit_invitation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION portal_private.publish_habit(uuid,text,text,text,text,integer[]),
  public.publish_habit(uuid,text,text,text,text,integer[]),
  portal_private.respond_habit_invitation(uuid,text,date), public.respond_habit_invitation(uuid,text,date),
  portal_private.read_habit_invitation(uuid), public.read_habit_invitation(uuid) TO authenticated;

COMMIT;
