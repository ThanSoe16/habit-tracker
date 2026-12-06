BEGIN;

-- Internal, explicit read allowlist. No direct table grants or user-data writes.
CREATE SCHEMA portal_private;
REVOKE ALL ON SCHEMA portal_private FROM PUBLIC, anon, authenticated, service_role;
CREATE FUNCTION portal_private.user_data_sources()
RETURNS TABLE(dataset text, label text, group_name text, fields text[], preview_fields text[], key_columns text[], sort_column text, optional boolean)
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$ VALUES
  ('habits','Habits','Habits',ARRAY['id','name','color','emoji','frequency','repeat_days','type','start_date','end_date','time_of_day','reminder_time','end_habit_date','end_habit_days','specific_dates','unit_type','unit','goal_value','timer_mode','time_unit','history','streak','created_at','updated_at','sort_order','habit_kind','reminder_snooze_minutes']::text[],ARRAY['name','habit_kind','frequency','streak']::text[],ARRAY['id']::text[],'updated_at',false),
  ('custom_units','Custom units','Habits',ARRAY['name','created_at']::text[],ARRAY['name','created_at']::text[],ARRAY['name']::text[],'created_at',false),
  ('habit_reminder_deliveries','Reminder deliveries','Habits',ARRAY['id','habit_id','reminder_date','scheduled_time','sent_at','snoozed_until','snooze_sent_at','created_at']::text[],ARRAY['habit_id','reminder_date','scheduled_time','sent_at']::text[],ARRAY['id']::text[],'created_at',false),
  ('goals','Goals','Goals',ARRAY['id','title','why','target_date','target_amount','currency','places','sub_ideas','savings','status','completion_note','energy_score','completed_at','created_at','updated_at']::text[],ARRAY['title','status','target_amount','currency']::text[],ARRAY['id']::text[],'updated_at',false),
  ('goal_settings','Goal preferences','Goals',ARRAY['show_completed_on_home']::text[],ARRAY['show_completed_on_home']::text[],ARRAY['user_id']::text[],'user_id',false),
  ('mood_entries','Mood entries','Mood',ARRAY['date_key','mood','label','emoji','tag','timestamp','updated_at','note']::text[],ARRAY['date_key','mood','label','tag']::text[],ARRAY['date_key']::text[],'updated_at',false),
  ('gym_plans','Workout plans','Workouts',ARRAY['day_index','day_name','title','is_rest_day','exercises','updated_at']::text[],ARRAY['day_name','title','is_rest_day']::text[],ARRAY['day_index']::text[],'updated_at',false),
  ('workout_logs','Workout history','Workouts',ARRAY['date_key','workout_data','updated_at']::text[],ARRAY['date_key','updated_at']::text[],ARRAY['date_key']::text[],'updated_at',false),
  ('gym_body_metrics','Body measurements','Workouts',ARRAY['id','logged_at','height_cm','weight_kg','target_weight_kg','body_fat_pct','muscle_mass_kg','fitness_goal','activity_level','notes','created_at','updated_at','dob','gender']::text[],ARRAY['logged_at','height_cm','weight_kg','fitness_goal']::text[],ARRAY['id']::text[],'updated_at',false),
  ('gym_custom_exercises','Custom exercises','Workouts',ARRAY['id','name','category','default_sets','default_reps','is_custom','created_at']::text[],ARRAY['name','category','default_sets','default_reps']::text[],ARRAY['id']::text[],'created_at',false),
  ('workout_exercises','Exercise library','Workouts',ARRAY['id','name','category','default_sets','default_reps','is_custom','created_at']::text[],ARRAY['name','category','default_sets','default_reps']::text[],ARRAY['id']::text[],'created_at',true),
  ('current_budget','Current balances','Budget',ARRAY['currency','balance','updated_at']::text[],ARRAY['currency','balance','updated_at']::text[],ARRAY['currency']::text[],'updated_at',false),
  ('incomes','Income','Budget',ARRAY['id','title','amount','currency','category','date','note','created_at']::text[],ARRAY['title','amount','currency','date']::text[],ARRAY['id']::text[],'created_at',false),
  ('expenses','Expenses','Budget',ARRAY['id','title','amount','currency','category','date','note','created_at']::text[],ARRAY['title','amount','currency','category','date']::text[],ARRAY['id']::text[],'created_at',false),
  ('monthly_salary','Recurring salary','Budget',ARRAY['id','title','amount','currency','category','is_enabled','disabled_reason','note','created_at']::text[],ARRAY['title','amount','currency','is_enabled']::text[],ARRAY['id']::text[],'created_at',false),
  ('family_budgets','Family budget','Budget',ARRAY['id','type','person','amount','currency','date','note','add_to_current_budget','entry_id','created_at']::text[],ARRAY['person','type','amount','currency','date']::text[],ARRAY['id']::text[],'created_at',false),
  ('currency_exchanges','Currency exchanges','Budget',ARRAY['id','title','from_currency','from_amount','to_currency','to_amount','rate','date','created_at']::text[],ARRAY['title','from_amount','from_currency','to_amount','to_currency']::text[],ARRAY['id']::text[],'created_at',false),
  ('loans','Loans','Budget',ARRAY['id','type','person_name','amount','currency','status','repaid_amount','due_date','date','note','created_at']::text[],ARRAY['person_name','type','amount','currency','status']::text[],ARRAY['id']::text[],'created_at',false),
  ('gold_holdings','Gold holdings','Budget',ARRAY['id','kyat','pae','yway','buy_price','currency','purchase_date','note','status','sell_price','sold_date','created_at','updated_at']::text[],ARRAY['kyat','pae','yway','buy_price','currency','status']::text[],ARRAY['id']::text[],'updated_at',false),
  ('savings_goals','Savings goals','Budget',ARRAY['id','name','currency','target_amount','unlock_date','unlock_rule','note','balance','target_reached_at','created_at']::text[],ARRAY['name','balance','target_amount','currency']::text[],ARRAY['id']::text[],'created_at',false),
  ('savings_transactions','Savings transactions','Budget',ARRAY['id','goal_id','kind','amount','person','note','to_budget','created_at']::text[],ARRAY['kind','amount','person','created_at']::text[],ARRAY['id']::text[],'created_at',false),
  ('relationship_fund_transactions','Relationship funds','Budget',ARRAY['id','title','amount','date','note','created_at','kind','person','money_source']::text[],ARRAY['title','kind','person','amount','date']::text[],ARRAY['id']::text[],'created_at',false),
  ('budget_settings','Budget preferences','Budget',ARRAY['id','default_currency','last_processed_month','updated_at']::text[],ARRAY['default_currency','last_processed_month']::text[],ARRAY['id']::text[],'updated_at',false),
  ('digital_wellbeing_daily_usage','Daily usage','Wellbeing',ARRAY['id','usage_date','screen_time_seconds','focus_time_seconds','pickup_count','notification_count','late_night_usage_seconds','app_limit_violations','wellbeing_score','created_at','updated_at']::text[],ARRAY['usage_date','screen_time_seconds','focus_time_seconds','wellbeing_score']::text[],ARRAY['id']::text[],'updated_at',false),
  ('digital_wellbeing_app_usage','App usage','Wellbeing',ARRAY['id','usage_date','app_identifier','app_name','category','usage_seconds','open_count','notification_count','created_at','updated_at']::text[],ARRAY['app_name','usage_date','usage_seconds','open_count']::text[],ARRAY['id']::text[],'updated_at',false),
  ('digital_wellbeing_app_limits','App limits','Wellbeing',ARRAY['id','app_identifier','app_name','daily_limit_seconds','warning_before_seconds','is_enabled','created_at','updated_at']::text[],ARRAY['app_name','daily_limit_seconds','is_enabled']::text[],ARRAY['id']::text[],'updated_at',false),
  ('digital_wellbeing_focus_sessions','Focus sessions','Wellbeing',ARRAY['id','started_at','ended_at','planned_duration_seconds','completed_duration_seconds','status','pause_count','created_at','updated_at']::text[],ARRAY['started_at','planned_duration_seconds','completed_duration_seconds','status']::text[],ARRAY['id']::text[],'updated_at',false),
  ('digital_wellbeing_focus_session_apps','Focus session apps','Wellbeing',ARRAY['id','focus_session_id','app_identifier','app_name','created_at']::text[],ARRAY['focus_session_id','app_name','created_at']::text[],ARRAY['id']::text[],'created_at',false),
  ('digital_wellbeing_user_challenges','Challenges','Wellbeing',ARRAY['id','challenge_id','started_at','ended_at','current_value','target_value','status','completed_at','created_at','updated_at']::text[],ARRAY['challenge_id','current_value','target_value','status']::text[],ARRAY['id']::text[],'updated_at',false),
  ('digital_wellbeing_insights','Insights','Wellbeing',ARRAY['id','insight_date','insight_type','title','message','value','previous_value','change_percent','severity','is_read','created_at']::text[],ARRAY['title','insight_date','severity','is_read']::text[],ARRAY['id']::text[],'created_at',false),
  ('digital_wellbeing_bedtime_settings','Bedtime settings','Wellbeing',ARRAY['id','bedtime','wake_time','active_days','bedtime_reminder_enabled','reduce_notifications','reduce_distracting_apps','grayscale_enabled','created_at','updated_at']::text[],ARRAY['bedtime','wake_time','active_days']::text[],ARRAY['id']::text[],'updated_at',false),
  ('digital_wellbeing_settings','Wellbeing settings','Wellbeing',ARRAY['id','daily_screen_time_goal_seconds','daily_focus_goal_seconds','daily_pickup_goal','screen_time_warning_enabled','excessive_usage_warning_enabled','app_limit_warning_enabled','default_focus_duration_seconds','focus_notifications_enabled','allow_emergency_focus_break','daily_summary_enabled','weekly_report_enabled','monthly_report_enabled','data_retention_days','created_at','updated_at']::text[],ARRAY['daily_screen_time_goal_seconds','daily_focus_goal_seconds','data_retention_days']::text[],ARRAY['id']::text[],'updated_at',false),
  ('digital_wellbeing_profiles','Wellbeing profile','Wellbeing',ARRAY['daily_limit_minutes','reminder_interval_minutes','updated_at']::text[],ARRAY['daily_limit_minutes','reminder_interval_minutes']::text[],ARRAY['user_id']::text[],'updated_at',true),
  ('social_media_sessions','Social media sessions','Wellbeing',ARRAY['id','platform','started_at','ended_at','duration_seconds','created_at']::text[],ARRAY['platform','started_at','duration_seconds']::text[],ARRAY['id']::text[],'created_at',true),
  ('social_media_urges','Social media urges','Wellbeing',ARRAY['id','platform','trigger','outcome','created_at']::text[],ARRAY['platform','trigger','outcome','created_at']::text[],ARRAY['id']::text[],'created_at',true),
  ('media_items','Media metadata','Media',ARRAY['id','type','title','file_size','duration','mime_type','created_at','updated_at']::text[],ARRAY['title','type','file_size','duration','mime_type']::text[],ARRAY['id']::text[],'updated_at',false),
  ('user_profiles','Profile & preferences','Settings',ARRAY['id','name','avatar_emoji','joined_at','reminders_enabled','daily_reminder_time','theme','updated_at','home_settings','gym_settings','ringtone','vibration_enabled','mood_settings','appearance_settings']::text[],ARRAY['name','avatar_emoji','joined_at','theme','reminders_enabled']::text[],ARRAY['id']::text[],'updated_at',false);
$$;

-- Queries use only the server-owned catalog below; callers cannot choose a table or field.
CREATE FUNCTION portal_private.read_user_data(p_user_id uuid, p_dataset text, p_page integer, p_key jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path = '' AS $$
DECLARE d record; owner_filter text; fields_sql text; keys_sql text; sort_sql text;
  key_filter text; result jsonb; total bigint;
BEGIN
  IF NOT public.is_portal_admin() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  IF p_user_id IS NULL OR p_dataset IS NULL OR p_page IS NULL OR p_page NOT BETWEEN 1 AND 100000
    THEN RAISE EXCEPTION 'Invalid input' USING ERRCODE = '22023'; END IF;
  SELECT * INTO d FROM portal_private.user_data_sources() WHERE dataset = p_dataset;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid dataset' USING ERRCODE = '22023'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN RETURN NULL; END IF;
  IF to_regclass(format('public.%I', d.dataset)) IS NULL
    THEN RAISE EXCEPTION 'Unavailable dataset' USING ERRCODE = '55000'; END IF;
  owner_filter := CASE WHEN d.dataset = 'digital_wellbeing_focus_session_apps'
    THEN 'EXISTS (SELECT 1 FROM public.digital_wellbeing_focus_sessions parent WHERE parent.id = t.focus_session_id AND parent.user_id = $1)'
    ELSE 't.user_id = $1' END;
  IF p_key IS NOT NULL THEN
    IF jsonb_typeof(p_key) <> 'object' THEN RAISE EXCEPTION 'Invalid record key' USING ERRCODE = '22023'; END IF;
    IF (SELECT count(*) FROM jsonb_object_keys(p_key)) <> cardinality(d.key_columns)
      OR EXISTS (SELECT 1 FROM jsonb_each(p_key) kv WHERE NOT (kv.key = ANY(d.key_columns))
        OR jsonb_typeof(kv.value) NOT IN ('string','number') OR length(kv.value::text) > 500)
      THEN RAISE EXCEPTION 'Invalid record key' USING ERRCODE = '22023'; END IF;
    SELECT string_agg(format('t.%I::text = $2->>%L', k, k), ' AND ') INTO key_filter FROM unnest(d.key_columns) k;
    SELECT string_agg(format('%L, t.%I', c, c), ',') INTO fields_sql FROM unnest(d.fields) c;
    EXECUTE format('SELECT jsonb_build_object(%s) FROM public.%I t WHERE %s AND %s', fields_sql, d.dataset, owner_filter, key_filter)
      INTO result USING p_user_id, p_key;
    RETURN result;
  END IF;
  SELECT string_agg(format('%L, t.%I', c, c), ',') INTO fields_sql FROM unnest(d.preview_fields) c;
  SELECT string_agg(format('%L, t.%I', k, k), ',') INTO keys_sql FROM unnest(d.key_columns) k;
  sort_sql := format('t.%I DESC NULLS LAST', d.sort_column);
  SELECT sort_sql || coalesce(string_agg(format(', t.%I DESC', k), ''), '') INTO sort_sql
    FROM unnest(d.key_columns) k WHERE k <> d.sort_column;
  EXECUTE format('SELECT count(*) FROM public.%I t WHERE %s', d.dataset, owner_filter) INTO total USING p_user_id;
  EXECUTE format('SELECT coalesce(jsonb_agg(page.item ORDER BY page.position), ''[]''::jsonb) FROM (
    SELECT jsonb_build_object(''key'',jsonb_build_object(%s),''values'',jsonb_build_object(%s)) AS item,
      row_number() OVER (ORDER BY %s) AS position
    FROM public.%I t WHERE %s ORDER BY %s LIMIT 20 OFFSET $2) page', keys_sql, fields_sql, sort_sql, d.dataset, owner_filter, sort_sql)
    INTO result USING p_user_id, (p_page - 1) * 20;
  RETURN jsonb_build_object('items',result,'total',total,'fields',to_jsonb(d.preview_fields));
END $$;

CREATE FUNCTION public.portal_user_summary(p_user_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE account jsonb; sources jsonb := '[]'; d record; n bigint; available boolean; owner_filter text;
BEGIN
  IF NOT public.is_portal_admin() THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  IF p_user_id IS NULL THEN RAISE EXCEPTION 'Invalid account' USING ERRCODE = '22023'; END IF;
  SELECT jsonb_build_object('id',u.id,'email',u.email,'name',coalesce(p.name,u.raw_user_meta_data->>'name',''),
    'created_at',u.created_at,'last_sign_in_at',u.last_sign_in_at,'banned_until',u.banned_until,
    'email_confirmed_at',u.email_confirmed_at,'is_admin',EXISTS(SELECT 1 FROM public.portal_admins a WHERE a.user_id = u.id))
    INTO account FROM auth.users u LEFT JOIN public.user_profiles p ON p.user_id = u.id AND p.id = 'default_user' WHERE u.id = p_user_id;
  IF account IS NULL THEN RETURN NULL; END IF;
  FOR d IN SELECT * FROM portal_private.user_data_sources() LOOP
    available := to_regclass(format('public.%I',d.dataset)) IS NOT NULL;
    IF NOT available AND NOT d.optional THEN RAISE EXCEPTION 'Incomplete data schema' USING ERRCODE = '55000'; END IF;
    n := NULL;
    IF available THEN
      owner_filter := CASE WHEN d.dataset = 'digital_wellbeing_focus_session_apps'
        THEN 'EXISTS (SELECT 1 FROM public.digital_wellbeing_focus_sessions parent WHERE parent.id = t.focus_session_id AND parent.user_id = $1)'
        ELSE 't.user_id = $1' END;
      EXECUTE format('SELECT count(*) FROM public.%I t WHERE %s',d.dataset,owner_filter) INTO n USING p_user_id;
    END IF;
    sources := sources || jsonb_build_array(jsonb_build_object('key',d.dataset,'label',d.label,'group',d.group_name,'count',n,'available',available));
  END LOOP;
  RETURN jsonb_build_object('account',account,'datasets',sources);
END $$;

CREATE FUNCTION public.portal_user_records(p_user_id uuid, p_dataset text, p_page integer DEFAULT 1) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT portal_private.read_user_data(p_user_id,p_dataset,p_page);
$$;
CREATE FUNCTION public.portal_user_record(p_user_id uuid, p_dataset text, p_key jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_key IS NULL THEN RAISE EXCEPTION 'Invalid record key' USING ERRCODE = '22023'; END IF;
  RETURN portal_private.read_user_data(p_user_id,p_dataset,1,p_key);
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA portal_private FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.portal_user_summary(uuid), public.portal_user_records(uuid,text,integer),
  public.portal_user_record(uuid,text,jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.portal_user_summary(uuid), public.portal_user_records(uuid,text,integer),
  public.portal_user_record(uuid,text,jsonb) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
