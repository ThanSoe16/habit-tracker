BEGIN;

-- Membership is provisioned by a database operator, never by public signup metadata.
CREATE TABLE public.portal_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.portal_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('create', 'update', 'delete', 'block', 'unblock')),
  target_id uuid,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE TABLE public.portal_contact_messages (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 100),
  email text NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
  topic text NOT NULL CHECK (topic IN ('General question', 'Product support', 'Feature idea', 'Partnership')),
  message text NOT NULL CHECK (length(btrim(message)) BETWEEN 10 AND 3000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX portal_audit_created_idx ON public.portal_audit_logs (created_at DESC, id DESC);
CREATE INDEX portal_contacts_created_idx ON public.portal_contact_messages (created_at DESC, id DESC);
ALTER TABLE public.portal_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_contact_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_admins, public.portal_audit_logs, public.portal_contact_messages
  FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.account_is_active() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM auth.users WHERE id = (SELECT auth.uid())
    AND (banned_until IS NULL OR banned_until <= now()));
$$;
CREATE FUNCTION public.is_portal_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.account_is_active() AND EXISTS (
    SELECT 1 FROM public.portal_admins WHERE user_id = (SELECT auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION public.account_is_active(), public.is_portal_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.account_is_active(), public.is_portal_admin() TO authenticated;

-- Restrictive policies intersect existing owner policies. A still-valid JWT cannot
-- bypass a ban or a deleted auth account. Future tables need the same boundary.
DO $$ DECLARE t record; BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public'
    AND rowsecurity AND tablename NOT LIKE 'portal_%'
  LOOP
    EXECUTE format('CREATE POLICY active_account_boundary ON public.%I AS RESTRICTIVE
      FOR ALL TO authenticated USING ((SELECT public.account_is_active()))
      WITH CHECK ((SELECT public.account_is_active()))', t.tablename);
  END LOOP;
END $$;
CREATE POLICY active_account_boundary ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.account_is_active())) WITH CHECK ((SELECT public.account_is_active()));

CREATE FUNCTION public.portal_overview() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_portal_admin() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  RETURN jsonb_build_object(
    'accounts', (SELECT count(*) FROM auth.users),
    'blocked', (SELECT count(*) FROM auth.users WHERE banned_until > now()),
    'unconfirmed', (SELECT count(*) FROM auth.users WHERE email_confirmed_at IS NULL),
    'messages', (SELECT count(*) FROM public.portal_contact_messages),
    'sent', (SELECT count(*) FROM public.portal_contact_messages WHERE status = 'sent'),
    'failed', (SELECT count(*) FROM public.portal_contact_messages WHERE status = 'failed'),
    'pending', (SELECT count(*) FROM public.portal_contact_messages WHERE status = 'pending')
  );
END $$;

CREATE FUNCTION public.portal_accounts(p_search text DEFAULT '', p_status text DEFAULT 'all', p_page integer DEFAULT 1)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE result jsonb;
BEGIN
  IF NOT public.is_portal_admin() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  IF p_page IS NULL OR p_search IS NULL OR p_status IS NULL OR p_page NOT BETWEEN 1 AND 100000 OR length(p_search) > 254 OR p_status NOT IN ('all','active','blocked','unconfirmed')
    THEN RAISE EXCEPTION 'Invalid filter' USING ERRCODE = '22023'; END IF;
  WITH filtered AS (
    SELECT u.id, u.email, coalesce(p.name, u.raw_user_meta_data->>'name', '') AS name,
      u.created_at, u.last_sign_in_at, u.banned_until, u.email_confirmed_at,
      EXISTS (SELECT 1 FROM public.portal_admins a WHERE a.user_id = u.id) AS is_admin
    FROM auth.users u LEFT JOIN public.user_profiles p ON p.user_id = u.id AND p.id = 'default_user'
    WHERE (p_search = '' OR strpos(lower(coalesce(u.email,'')), lower(p_search)) > 0
      OR strpos(lower(coalesce(p.name, u.raw_user_meta_data->>'name', '')), lower(p_search)) > 0
      OR u.id::text = p_search)
      AND (p_status = 'all' OR (p_status = 'blocked' AND u.banned_until > now())
        OR (p_status = 'active' AND (u.banned_until IS NULL OR u.banned_until <= now()))
        OR (p_status = 'unconfirmed' AND u.email_confirmed_at IS NULL))
  ), page AS (SELECT * FROM filtered ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET (p_page - 1) * 20)
  SELECT jsonb_build_object('items', coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY created_at DESC, id DESC) FROM page), '[]'::jsonb),
    'total', (SELECT count(*) FROM filtered)) INTO result;
  RETURN result;
END $$;

CREATE FUNCTION public.portal_audit(p_search text DEFAULT '', p_status text DEFAULT 'all', p_page integer DEFAULT 1)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE result jsonb;
BEGIN
  IF NOT public.is_portal_admin() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  IF p_page IS NULL OR p_search IS NULL OR p_status IS NULL OR p_page NOT BETWEEN 1 AND 100000 OR length(p_search) > 254 OR p_status NOT IN ('all','pending','succeeded','failed')
    THEN RAISE EXCEPTION 'Invalid filter' USING ERRCODE = '22023'; END IF;
  WITH filtered AS (
    SELECT l.id, l.actor_id, coalesce(u.email, l.actor_id::text) AS actor,
      l.action, l.target_id, l.status, l.created_at, l.completed_at
    FROM public.portal_audit_logs l LEFT JOIN auth.users u ON u.id = l.actor_id
    WHERE (p_status = 'all' OR l.status = p_status)
      AND (p_search = '' OR strpos(lower(l.action || ' ' || coalesce(l.target_id::text,'') || ' ' || coalesce(u.email,l.actor_id::text)), lower(p_search)) > 0)
  ), page AS (SELECT * FROM filtered ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET (p_page - 1) * 20)
  SELECT jsonb_build_object('items', coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY created_at DESC, id DESC) FROM page), '[]'::jsonb),
    'total', (SELECT count(*) FROM filtered)) INTO result;
  RETURN result;
END $$;

CREATE FUNCTION public.portal_messages(p_search text DEFAULT '', p_status text DEFAULT 'all', p_page integer DEFAULT 1)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE result jsonb;
BEGIN
  IF NOT public.is_portal_admin() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  IF p_page IS NULL OR p_search IS NULL OR p_status IS NULL OR p_page NOT BETWEEN 1 AND 100000 OR length(p_search) > 254 OR p_status NOT IN ('all','pending','sent','failed')
    THEN RAISE EXCEPTION 'Invalid filter' USING ERRCODE = '22023'; END IF;
  WITH filtered AS (
    SELECT id, name, email, topic, status, created_at, completed_at
    FROM public.portal_contact_messages
    WHERE (p_status = 'all' OR status = p_status)
      AND (p_search = '' OR strpos(lower(name || ' ' || email || ' ' || topic), lower(p_search)) > 0)
  ), page AS (SELECT * FROM filtered ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET (p_page - 1) * 20)
  SELECT jsonb_build_object('items', coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY created_at DESC, id DESC) FROM page), '[]'::jsonb),
    'total', (SELECT count(*) FROM filtered)) INTO result;
  RETURN result;
END $$;

CREATE FUNCTION public.portal_message(p_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_portal_admin() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  RETURN (SELECT jsonb_build_object('id', id, 'name', name, 'email', email, 'topic', topic,
    'message', message, 'status', status, 'created_at', created_at, 'completed_at', completed_at)
    FROM public.portal_contact_messages WHERE id = p_id);
END $$;

-- Only the authenticated Edge Function can prepare/complete Auth Admin API actions.
CREATE FUNCTION public.portal_prepare_action(p_actor uuid, p_action text, p_target uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE log_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.portal_admins a JOIN auth.users u ON u.id = a.user_id
    WHERE a.user_id = p_actor AND (u.banned_until IS NULL OR u.banned_until <= now()))
    THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  IF p_action NOT IN ('create','update','delete','block','unblock')
    THEN RAISE EXCEPTION 'Invalid action'; END IF;
  IF p_action <> 'create' AND (p_target IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_target))
    THEN RAISE EXCEPTION 'Unavailable account'; END IF;
  IF EXISTS (SELECT 1 FROM public.portal_admins WHERE user_id = p_target)
    THEN RAISE EXCEPTION 'Administrator accounts are protected'; END IF;
  INSERT INTO public.portal_audit_logs (actor_id, action, target_id)
    VALUES (p_actor, p_action, p_target) RETURNING id INTO log_id;
  RETURN log_id;
END $$;
CREATE FUNCTION public.portal_finish_action(p_id uuid, p_status text, p_target uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_status NOT IN ('succeeded','failed') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  UPDATE public.portal_audit_logs SET status = p_status, target_id = coalesce(p_target, target_id), completed_at = now()
    WHERE id = p_id AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Unavailable audit entry'; END IF;
END $$;

CREATE FUNCTION public.portal_archive_contact(p_id uuid, p_name text, p_email text, p_topic text, p_message text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.portal_contact_messages (id, name, email, topic, message)
    VALUES (p_id, p_name, p_email, p_topic, p_message);
  RETURN p_id;
END $$;
CREATE FUNCTION public.portal_complete_contact(p_id uuid, p_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_status NOT IN ('sent','failed') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  UPDATE public.portal_contact_messages SET status = p_status, completed_at = now()
    WHERE id = p_id AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Unavailable message'; END IF;
END $$;

-- Keep the application profile consistent with names edited through Auth Admin.
CREATE FUNCTION public.portal_sync_profile_name() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.raw_user_meta_data->>'name' IS DISTINCT FROM OLD.raw_user_meta_data->>'name'
    AND length(btrim(NEW.raw_user_meta_data->>'name')) BETWEEN 1 AND 100 THEN
    UPDATE public.user_profiles SET name = NEW.raw_user_meta_data->>'name' WHERE user_id = NEW.id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER portal_sync_profile_name AFTER UPDATE OF raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.portal_sync_profile_name();

REVOKE ALL ON FUNCTION public.portal_overview(), public.portal_accounts(text,text,integer),
  public.portal_audit(text,text,integer), public.portal_messages(text,text,integer), public.portal_message(uuid),
  public.portal_prepare_action(uuid,text,uuid), public.portal_finish_action(uuid,text,uuid),
  public.portal_archive_contact(uuid,text,text,text,text), public.portal_complete_contact(uuid,text),
  public.portal_sync_profile_name() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.portal_overview(), public.portal_accounts(text,text,integer),
  public.portal_audit(text,text,integer), public.portal_messages(text,text,integer), public.portal_message(uuid)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.portal_prepare_action(uuid,text,uuid), public.portal_finish_action(uuid,text,uuid),
  public.portal_archive_contact(uuid,text,text,text,text), public.portal_complete_contact(uuid,text) TO service_role;

COMMIT;
