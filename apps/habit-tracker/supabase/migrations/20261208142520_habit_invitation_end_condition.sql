BEGIN;

ALTER TABLE public.habit_announcements ADD COLUMN end_habit_date date, ADD COLUMN end_habit_days integer;
-- Legacy publications remain unbounded. Enabled conditions require a fixed start
-- and exactly one mode; the end date is inclusive and the start date is day 1.
ALTER TABLE public.habit_announcements ADD CONSTRAINT announcement_end_condition CHECK (
  (end_habit_date IS NULL AND end_habit_days IS NULL) OR
  (type='habit' AND start_date IS NOT NULL AND
    ((end_habit_date IS NOT NULL AND end_habit_days IS NULL AND end_habit_date >= start_date)
    OR (end_habit_date IS NULL AND end_habit_days IS NOT NULL AND end_habit_days >= 1
      AND start_date + (end_habit_days - 1) <= DATE '9999-12-31')))
), ADD CONSTRAINT announcement_dates_within_end CHECK (
  coalesce(end_habit_date,start_date+(end_habit_days-1)) IS NULL
  OR coalesce(end_habit_date,start_date+(end_habit_days-1)) >= ALL(specific_dates)
);

CREATE OR REPLACE FUNCTION portal_private.publish_habit(p_id uuid,p_name text,p_description text,
  p_habit_kind text,p_frequency text,p_repeat_days integer[],p_settings jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE saved public.habit_announcements; candidate public.habit_announcements; recipients integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_portal_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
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
  INSERT INTO public.habit_announcements(id,created_by,name,description,habit_kind,frequency,repeat_days,type,
    start_date,specific_dates,unit_type,goal_value,timer_mode,time_unit,unit,end_habit_date,end_habit_days)
    VALUES (candidate.id,candidate.created_by,candidate.name,candidate.description,candidate.habit_kind,
      candidate.frequency,candidate.repeat_days,candidate.type,candidate.start_date,candidate.specific_dates,
      candidate.unit_type,candidate.goal_value,candidate.timer_mode,candidate.time_unit,candidate.unit,candidate.end_habit_date,candidate.end_habit_days)
    ON CONFLICT(id) DO NOTHING RETURNING * INTO saved;
  IF NOT FOUND THEN
    SELECT * INTO saved FROM public.habit_announcements WHERE id=p_id;
    IF ROW(saved.type,saved.created_by,saved.name,saved.description,saved.habit_kind,saved.frequency,saved.repeat_days,
      saved.start_date,saved.specific_dates,saved.unit_type,saved.goal_value,saved.timer_mode,saved.time_unit,saved.unit,saved.end_habit_date,saved.end_habit_days)
      IS DISTINCT FROM ROW(candidate.type,candidate.created_by,candidate.name,candidate.description,candidate.habit_kind,
        candidate.frequency,candidate.repeat_days,candidate.start_date,candidate.specific_dates,candidate.unit_type,
        candidate.goal_value,candidate.timer_mode,candidate.time_unit,candidate.unit,candidate.end_habit_date,candidate.end_habit_days) THEN
      RAISE EXCEPTION 'Request conflict' USING ERRCODE='22023';
    END IF;
  ELSE
    INSERT INTO public.habit_invitations(announcement_id,user_id) SELECT saved.id,id FROM auth.users;
  END IF;
  SELECT count(*) INTO recipients FROM public.habit_invitations WHERE announcement_id=saved.id;
  RETURN to_jsonb(saved)||jsonb_build_object('recipients',recipients);
END $$;

CREATE OR REPLACE FUNCTION portal_private.respond_habit_invitation(p_id uuid,p_decision text,p_start_date date)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE invitation public.habit_invitations; announcement public.habit_announcements; saved_habit text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.account_is_active() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
  END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('accepted','rejected') OR p_start_date IS NULL THEN
    RAISE EXCEPTION 'Invalid response' USING ERRCODE='22023';
  END IF;
  SELECT * INTO invitation FROM public.habit_invitations WHERE id=p_id AND user_id=auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unavailable' USING ERRCODE='42501'; END IF;
  IF invitation.status<>'pending' THEN
    IF invitation.status<>p_decision THEN RAISE EXCEPTION 'Already answered' USING ERRCODE='22023'; END IF;
    RETURN to_jsonb(invitation);
  END IF;
  IF p_decision='accepted' THEN
    SELECT * INTO STRICT announcement FROM public.habit_announcements WHERE id=invitation.announcement_id;
    saved_habit:=gen_random_uuid()::text;
    INSERT INTO public.habits(id,user_id,name,habit_kind,frequency,repeat_days,color,emoji,type,
      start_date,specific_dates,unit_type,goal_value,timer_mode,time_unit,unit,end_habit_date,end_habit_days,created_at,history,streak,sort_order)
      VALUES(saved_habit,auth.uid(),announcement.name,announcement.habit_kind,announcement.frequency,
        to_jsonb(announcement.repeat_days),'#6366F1','✨',announcement.type,
        coalesce(announcement.start_date,p_start_date)::text,to_jsonb(announcement.specific_dates),
        announcement.unit_type,announcement.goal_value,announcement.timer_mode,announcement.time_unit,announcement.unit,
        announcement.end_habit_date::text,announcement.end_habit_days,
        to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        '{}',0,(SELECT coalesce(max(sort_order),-1)+1 FROM public.habits WHERE user_id=auth.uid()));
  END IF;
  UPDATE public.habit_invitations SET status=p_decision,habit_id=saved_habit,
    read_at=coalesce(read_at,now()),responded_at=now() WHERE id=invitation.id RETURNING * INTO invitation;
  RETURN to_jsonb(invitation);
END $$;


COMMIT;
