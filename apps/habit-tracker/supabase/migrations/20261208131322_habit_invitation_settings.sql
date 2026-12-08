BEGIN;

ALTER TABLE public.habit_announcements
  ADD COLUMN start_date date,
  ADD COLUMN specific_dates date[] NOT NULL DEFAULT '{}',
  ADD COLUMN unit_type text NOT NULL DEFAULT 'simple',
  ADD COLUMN goal_value numeric,
  ADD COLUMN timer_mode text,
  ADD COLUMN time_unit text,
  ADD COLUMN unit text;

-- Replace only the original frequency/repeat constraints; preserve all other
-- constraints, grants, recipient policies and existing announcements.
DO $$ DECLARE item record; BEGIN
  FOR item IN SELECT conname FROM pg_constraint WHERE conrelid='public.habit_announcements'::regclass
    AND contype='c' AND conkey && ARRAY[
      (SELECT attnum FROM pg_attribute WHERE attrelid='public.habit_announcements'::regclass AND attname='frequency'),
      (SELECT attnum FROM pg_attribute WHERE attrelid='public.habit_announcements'::regclass AND attname='repeat_days')
    ]::smallint[]
  LOOP EXECUTE format('ALTER TABLE public.habit_announcements DROP CONSTRAINT %I',item.conname); END LOOP;
END $$;
UPDATE public.habit_announcements SET repeat_days=ARRAY[0,1,2,3,4,5,6]
  WHERE frequency='daily' AND cardinality(repeat_days)=0;
ALTER TABLE public.habit_announcements
  ADD CONSTRAINT announcement_schedule CHECK (
    array_position(repeat_days,NULL) IS NULL AND
    ((frequency IN ('daily','weekly') AND cardinality(repeat_days) BETWEEN 1 AND 7
      AND repeat_days <@ ARRAY[0,1,2,3,4,5,6] AND cardinality(specific_dates)=0)
    OR (frequency='monthly' AND cardinality(repeat_days) BETWEEN 1 AND 31
      AND repeat_days <@ ARRAY[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31]
      AND cardinality(specific_dates)=0)
    OR (frequency='specific' AND cardinality(repeat_days)=0 AND cardinality(specific_dates) BETWEEN 1 AND 366))
    AND array_position(specific_dates,NULL) IS NULL
    AND (start_date IS NULL OR start_date <= ALL(specific_dates))
  ),
  ADD CONSTRAINT announcement_measurement CHECK (
    (unit_type='simple' AND goal_value IS NULL AND timer_mode IS NULL AND time_unit IS NULL AND unit IS NULL)
    OR (unit_type='duration' AND goal_value >= 1 AND goal_value < 'Infinity'::numeric
      AND timer_mode IN ('down','up') AND timer_mode IS NOT NULL AND time_unit IS NULL AND unit IS NULL)
    OR (unit_type='time' AND goal_value >= 1 AND goal_value < 'Infinity'::numeric
      AND time_unit IN ('hr','min','sec') AND time_unit IS NOT NULL AND timer_mode IS NULL AND unit IS NULL)
    OR (unit_type='count' AND goal_value >= 1 AND goal_value < 'Infinity'::numeric
      AND unit IS NOT NULL AND length(btrim(unit)) BETWEEN 1 AND 80 AND timer_mode IS NULL AND time_unit IS NULL)
  ),
  ADD CONSTRAINT announcement_target_required CHECK (unit_type='simple' OR goal_value IS NOT NULL);

DROP FUNCTION public.publish_habit(uuid,text,text,text,text,integer[]);
DROP FUNCTION portal_private.publish_habit(uuid,text,text,text,text,integer[]);
CREATE FUNCTION portal_private.publish_habit(p_id uuid,p_name text,p_description text,
  p_habit_kind text,p_frequency text,p_repeat_days integer[],p_settings jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE saved public.habit_announcements; candidate public.habit_announcements; recipients integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_portal_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
  END IF;
  IF p_settings IS NULL OR jsonb_typeof(p_settings)<>'object' OR
    p_settings - ARRAY['start_date','specific_dates','unit_type','goal_value','timer_mode','time_unit','unit'] <> '{}'::jsonb THEN
    RAISE EXCEPTION 'Invalid settings' USING ERRCODE='22023';
  END IF;
  SELECT * INTO candidate FROM jsonb_populate_record(NULL::public.habit_announcements,
    p_settings || jsonb_build_object('id',p_id,'created_by',auth.uid(),'name',btrim(p_name),
      'description',btrim(p_description),'habit_kind',p_habit_kind,'frequency',p_frequency,
      'repeat_days',CASE WHEN p_frequency='daily' AND cardinality(p_repeat_days)=0
        THEN ARRAY[0,1,2,3,4,5,6] ELSE p_repeat_days END,
      'unit_type',coalesce(p_settings->>'unit_type','simple'),
      'specific_dates',coalesce(p_settings->'specific_dates','[]'::jsonb)));
  IF cardinality(candidate.repeat_days) IS DISTINCT FROM (SELECT count(DISTINCT day) FROM unnest(candidate.repeat_days) AS day)
    OR cardinality(candidate.specific_dates) IS DISTINCT FROM (SELECT count(DISTINCT day) FROM unnest(candidate.specific_dates) AS day) THEN
    RAISE EXCEPTION 'Duplicate or missing schedule days' USING ERRCODE='22023';
  END IF;
  INSERT INTO public.habit_announcements(id,created_by,name,description,habit_kind,frequency,repeat_days,
    start_date,specific_dates,unit_type,goal_value,timer_mode,time_unit,unit)
    VALUES (candidate.id,candidate.created_by,candidate.name,candidate.description,candidate.habit_kind,
      candidate.frequency,candidate.repeat_days,candidate.start_date,candidate.specific_dates,
      candidate.unit_type,candidate.goal_value,candidate.timer_mode,candidate.time_unit,candidate.unit)
    ON CONFLICT(id) DO NOTHING RETURNING * INTO saved;
  IF NOT FOUND THEN
    SELECT * INTO saved FROM public.habit_announcements WHERE id=p_id;
    IF ROW(saved.created_by,saved.name,saved.description,saved.habit_kind,saved.frequency,saved.repeat_days,
      saved.start_date,saved.specific_dates,saved.unit_type,saved.goal_value,saved.timer_mode,saved.time_unit,saved.unit)
      IS DISTINCT FROM ROW(candidate.created_by,candidate.name,candidate.description,candidate.habit_kind,
        candidate.frequency,candidate.repeat_days,candidate.start_date,candidate.specific_dates,candidate.unit_type,
        candidate.goal_value,candidate.timer_mode,candidate.time_unit,candidate.unit) THEN
      RAISE EXCEPTION 'Request conflict' USING ERRCODE='22023';
    END IF;
  ELSE
    INSERT INTO public.habit_invitations(announcement_id,user_id) SELECT saved.id,id FROM auth.users;
  END IF;
  SELECT count(*) INTO recipients FROM public.habit_invitations WHERE announcement_id=saved.id;
  RETURN to_jsonb(saved)||jsonb_build_object('recipients',recipients);
END $$;
CREATE FUNCTION public.publish_habit(p_id uuid,p_name text,p_description text,
  p_habit_kind text,p_frequency text,p_repeat_days integer[],p_settings jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$
  SELECT portal_private.publish_habit(p_id,p_name,p_description,p_habit_kind,p_frequency,p_repeat_days,p_settings);
$$;
REVOKE ALL ON FUNCTION public.publish_habit(uuid,text,text,text,text,integer[],jsonb),
  portal_private.publish_habit(uuid,text,text,text,text,integer[],jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.publish_habit(uuid,text,text,text,text,integer[],jsonb),
  portal_private.publish_habit(uuid,text,text,text,text,integer[],jsonb) TO authenticated;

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
      start_date,specific_dates,unit_type,goal_value,timer_mode,time_unit,unit,created_at,history,streak,sort_order)
      VALUES(saved_habit,auth.uid(),announcement.name,announcement.habit_kind,announcement.frequency,
        to_jsonb(announcement.repeat_days),'#6366F1','✨','habit',
        coalesce(announcement.start_date,p_start_date)::text,to_jsonb(announcement.specific_dates),
        announcement.unit_type,announcement.goal_value,announcement.timer_mode,announcement.time_unit,announcement.unit,
        to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        '{}',0,(SELECT coalesce(max(sort_order),-1)+1 FROM public.habits WHERE user_id=auth.uid()));
  END IF;
  UPDATE public.habit_invitations SET status=p_decision,habit_id=saved_habit,
    read_at=coalesce(read_at,now()),responded_at=now() WHERE id=invitation.id RETURNING * INTO invitation;
  RETURN to_jsonb(invitation);
END $$;
COMMIT;
