BEGIN;

-- Admin-only aggregate: recipient table access remains restricted to each user.
-- All counters are read in one snapshot and are not limited by API pagination.
CREATE FUNCTION portal_private.habit_invitation_response_counts(p_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_portal_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.habit_announcements WHERE id=p_id) THEN
    RAISE EXCEPTION 'Unavailable' USING ERRCODE='42501';
  END IF;
  RETURN (
    SELECT jsonb_build_object(
      'announcement_id',p_id,
      'total',count(*),
      'accepted',count(*) FILTER (WHERE status='accepted'),
      'rejected',count(*) FILTER (WHERE status='rejected'),
      'pending',count(*) FILTER (WHERE status='pending')
    ) FROM public.habit_invitations WHERE announcement_id=p_id
  );
END $$;

CREATE FUNCTION public.habit_invitation_response_counts(p_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
  SELECT portal_private.habit_invitation_response_counts(p_id);
$$;
REVOKE ALL ON FUNCTION portal_private.habit_invitation_response_counts(uuid),
  public.habit_invitation_response_counts(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION portal_private.habit_invitation_response_counts(uuid),
  public.habit_invitation_response_counts(uuid) TO authenticated;

COMMIT;
