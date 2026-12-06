BEGIN;
-- PostgREST includes the conflict key in the upsert's UPDATE clause.
GRANT UPDATE (id) ON public.goals TO authenticated;
CREATE FUNCTION public.prevent_goal_id_change() RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Goal ID cannot change' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER goals_prevent_id_change
  BEFORE UPDATE ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.prevent_goal_id_change();
COMMIT;
