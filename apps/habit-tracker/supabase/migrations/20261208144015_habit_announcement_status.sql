BEGIN;

-- Preserve invitations already sent; every newly created item starts as a draft.
ALTER TABLE public.habit_announcements
  ADD COLUMN status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  ADD COLUMN published_at timestamptz,
  ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1);
UPDATE public.habit_announcements SET status='published',published_at=created_at;
ALTER TABLE public.habit_announcements ADD CONSTRAINT announcement_publication_state CHECK (
  (status='draft' AND published_at IS NULL) OR (status='published' AND published_at IS NOT NULL)
);

-- A published snapshot is permanent. Allow only Auth's creator FK cleanup.
CREATE FUNCTION portal_private.lock_published_announcement() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
  IF OLD.status='published' AND
    (to_jsonb(NEW)-'created_by' IS DISTINCT FROM to_jsonb(OLD)-'created_by'
      OR (NEW.created_by IS DISTINCT FROM OLD.created_by AND NEW.created_by IS NOT NULL)) THEN
    RAISE EXCEPTION 'Published items are locked' USING ERRCODE='55000';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION portal_private.lock_published_announcement() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER lock_published_announcement BEFORE UPDATE ON public.habit_announcements
  FOR EACH ROW EXECUTE FUNCTION portal_private.lock_published_announcement();

ALTER POLICY recipient_reads_announcement ON public.habit_announcements USING (
  (SELECT public.account_is_active()) AND ((SELECT public.is_portal_admin()) OR
    (status='published' AND EXISTS (SELECT 1 FROM public.habit_invitations i
      WHERE i.announcement_id=habit_announcements.id AND i.user_id=(SELECT auth.uid()))))
);

CREATE FUNCTION portal_private.save_habit_draft(p_id uuid,p_name text,p_description text,
  p_habit_kind text,p_frequency text,p_repeat_days integer[],p_settings jsonb,p_expected_revision integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE saved public.habit_announcements; candidate public.habit_announcements; matches boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_portal_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
  END IF;
  IF p_expected_revision IS NOT NULL AND p_expected_revision < 1 THEN
    RAISE EXCEPTION 'Invalid revision' USING ERRCODE='22023';
  END IF;
  IF p_settings IS NULL OR jsonb_typeof(p_settings)<>'object' OR
    p_settings - ARRAY['type','start_date','specific_dates','unit_type','goal_value','timer_mode','time_unit','unit','end_habit_date','end_habit_days'] <> '{}'::jsonb THEN
    RAISE EXCEPTION 'Invalid settings' USING ERRCODE='22023';
  END IF;
  SELECT * INTO candidate FROM jsonb_populate_record(NULL::public.habit_announcements,
    p_settings || jsonb_build_object('id',p_id,'created_by',auth.uid(),'name',btrim(p_name),
      'description',btrim(p_description),'habit_kind',p_habit_kind,'frequency',p_frequency,
      'repeat_days',CASE WHEN p_frequency='daily' AND cardinality(p_repeat_days)=0
        THEN ARRAY[0,1,2,3,4,5,6] ELSE p_repeat_days END,
      'type',coalesce(p_settings->>'type','habit'),
      'unit_type',coalesce(p_settings->>'unit_type','simple'),
      'specific_dates',coalesce(p_settings->'specific_dates','[]'::jsonb)));
  IF cardinality(candidate.repeat_days) IS DISTINCT FROM (SELECT count(DISTINCT day) FROM unnest(candidate.repeat_days) AS day)
    OR cardinality(candidate.specific_dates) IS DISTINCT FROM (SELECT count(DISTINCT day) FROM unnest(candidate.specific_dates) AS day) THEN
    RAISE EXCEPTION 'Duplicate or missing schedule days' USING ERRCODE='22023';
  END IF;
  SELECT * INTO saved FROM public.habit_announcements WHERE id=p_id FOR UPDATE;
  IF NOT FOUND THEN
    IF p_expected_revision IS NOT NULL THEN
      RAISE EXCEPTION 'Unavailable' USING ERRCODE='42501';
    END IF;
  INSERT INTO public.habit_announcements(id,created_by,name,description,habit_kind,frequency,repeat_days,type,
    start_date,specific_dates,unit_type,goal_value,timer_mode,time_unit,unit,end_habit_date,end_habit_days)
    VALUES (candidate.id,candidate.created_by,candidate.name,candidate.description,candidate.habit_kind,
      candidate.frequency,candidate.repeat_days,candidate.type,candidate.start_date,candidate.specific_dates,
      candidate.unit_type,candidate.goal_value,candidate.timer_mode,candidate.time_unit,candidate.unit,candidate.end_habit_date,candidate.end_habit_days)
    ON CONFLICT(id) DO NOTHING RETURNING * INTO saved;
    IF FOUND THEN RETURN to_jsonb(saved); END IF;
    -- Concurrent creates with the same request ID serialize on the inserted row.
    SELECT * INTO saved FROM public.habit_announcements WHERE id=p_id FOR UPDATE;
  END IF;
  IF saved.status<>'draft' THEN
    RAISE EXCEPTION 'Published items are locked' USING ERRCODE='55000';
  END IF;
  matches := ROW(saved.type,saved.name,saved.description,saved.habit_kind,saved.frequency,saved.repeat_days,saved.start_date,saved.specific_dates,saved.unit_type,saved.goal_value,saved.timer_mode,saved.time_unit,saved.unit,saved.end_habit_date,saved.end_habit_days) IS NOT DISTINCT FROM ROW(candidate.type,candidate.name,candidate.description,candidate.habit_kind,candidate.frequency,candidate.repeat_days,candidate.start_date,candidate.specific_dates,candidate.unit_type,candidate.goal_value,candidate.timer_mode,candidate.time_unit,candidate.unit,candidate.end_habit_date,candidate.end_habit_days);
  IF p_expected_revision IS NULL THEN
    IF NOT matches OR saved.created_by IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Request conflict' USING ERRCODE='22023';
    END IF;
  ELSE
    IF saved.type IS DISTINCT FROM candidate.type THEN
      RAISE EXCEPTION 'Cannot change item type' USING ERRCODE='22023';
    END IF;
    IF saved.revision<>p_expected_revision THEN
      IF matches AND saved.revision=p_expected_revision+1 THEN RETURN to_jsonb(saved); END IF;
      RAISE EXCEPTION 'Draft changed; reload before continuing' USING ERRCODE='40001';
    END IF;
    IF NOT matches THEN
      UPDATE public.habit_announcements SET type=candidate.type,
      name=candidate.name,
      description=candidate.description,
      habit_kind=candidate.habit_kind,
      frequency=candidate.frequency,
      repeat_days=candidate.repeat_days,
      start_date=candidate.start_date,
      specific_dates=candidate.specific_dates,
      unit_type=candidate.unit_type,
      goal_value=candidate.goal_value,
      timer_mode=candidate.timer_mode,
      time_unit=candidate.time_unit,
      unit=candidate.unit,
      end_habit_date=candidate.end_habit_date,
      end_habit_days=candidate.end_habit_days,revision=revision+1
        WHERE id=p_id RETURNING * INTO saved;
    END IF;
  END IF;
  RETURN to_jsonb(saved);
END $$;

CREATE FUNCTION public.save_habit_draft(p_id uuid,p_name text,p_description text,
  p_habit_kind text,p_frequency text,p_repeat_days integer[],p_settings jsonb,
  p_expected_revision integer DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
  SELECT portal_private.save_habit_draft(p_id,p_name,p_description,p_habit_kind,p_frequency,
    p_repeat_days,p_settings,p_expected_revision);
$$;

-- Older admin clients can save a draft, but cannot bypass manual publication.
CREATE OR REPLACE FUNCTION portal_private.publish_habit(p_id uuid,p_name text,p_description text,
  p_habit_kind text,p_frequency text,p_repeat_days integer[],p_settings jsonb) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
  SELECT portal_private.save_habit_draft(p_id,p_name,p_description,p_habit_kind,p_frequency,
    p_repeat_days,p_settings,NULL)||jsonb_build_object('recipients',0);
$$;

CREATE FUNCTION portal_private.publish_habit_draft(p_id uuid,p_expected_revision integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE saved public.habit_announcements; recipients integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_portal_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
  END IF;
  IF p_expected_revision IS NULL OR p_expected_revision<1 THEN
    RAISE EXCEPTION 'Invalid revision' USING ERRCODE='22023';
  END IF;
  SELECT * INTO saved FROM public.habit_announcements WHERE id=p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unavailable' USING ERRCODE='42501'; END IF;
  IF saved.status='draft' THEN
    IF saved.revision<>p_expected_revision THEN
      RAISE EXCEPTION 'Draft changed; reload before publishing' USING ERRCODE='40001';
    END IF;
    UPDATE public.habit_announcements SET status='published',published_at=now(),revision=revision+1
      WHERE id=p_id RETURNING * INTO saved;
    -- Fan-out happens only once, atomically with this irreversible transition.
    INSERT INTO public.habit_invitations(announcement_id,user_id) SELECT saved.id,id FROM auth.users;
  ELSIF saved.revision<>p_expected_revision+1 THEN
    RAISE EXCEPTION 'Publication conflict' USING ERRCODE='40001';
  END IF;
  SELECT count(*) INTO recipients FROM public.habit_invitations WHERE announcement_id=saved.id;
  RETURN to_jsonb(saved)||jsonb_build_object('recipients',recipients);
END $$;
CREATE FUNCTION public.publish_habit_draft(p_id uuid,p_expected_revision integer) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
  SELECT portal_private.publish_habit_draft(p_id,p_expected_revision);
$$;
REVOKE ALL ON FUNCTION
  portal_private.save_habit_draft(uuid,text,text,text,text,integer[],jsonb,integer),
  public.save_habit_draft(uuid,text,text,text,text,integer[],jsonb,integer),
  portal_private.publish_habit_draft(uuid,integer),public.publish_habit_draft(uuid,integer)
  FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION
  portal_private.save_habit_draft(uuid,text,text,text,text,integer[],jsonb,integer),
  public.save_habit_draft(uuid,text,text,text,text,integer[],jsonb,integer),
  portal_private.publish_habit_draft(uuid,integer),public.publish_habit_draft(uuid,integer)
  TO authenticated;
COMMIT;
