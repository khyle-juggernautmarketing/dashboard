-- Add name column to appointments and backfill from linked leads
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS name text;

UPDATE public.appointments a
SET name = NULLIF(TRIM(BOTH FROM CONCAT_WS(' ', l.first_name, l.last_name)), '')
FROM public.leads l
WHERE a.lead_no = l.lead_no
  AND (a.name IS NULL OR TRIM(a.name) = '');

CREATE OR REPLACE FUNCTION public.set_appointment_name_from_lead()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF (NEW.name IS NULL OR TRIM(NEW.name) = '') AND NEW.lead_no IS NOT NULL THEN
    SELECT NULLIF(TRIM(BOTH FROM CONCAT_WS(' ', first_name, last_name)), '')
    INTO NEW.name
    FROM public.leads
    WHERE lead_no = NEW.lead_no;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS appointments_set_name ON public.appointments;

CREATE TRIGGER appointments_set_name
  BEFORE INSERT OR UPDATE OF lead_no, name ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_appointment_name_from_lead();

-- Admin profile listing without service role key
CREATE OR REPLACE FUNCTION public.list_profiles_for_admin()
RETURNS SETOF public.profiles
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  RETURN QUERY
  SELECT *
  FROM public.profiles
  ORDER BY created_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.list_profiles_for_admin() TO authenticated;

-- Restrict dashboard to active ad accounts only
UPDATE public.ad_accounts
SET is_enabled = false;

UPDATE public.ad_accounts
SET is_enabled = true
WHERE account_name ILIKE '%executive contracting%'
   OR account_name ILIKE '%ics roofing%'
   OR account_name ILIKE '%ics construction%'
   OR account_name ILIKE '%union home improvement%'
   OR account_name ILIKE '%tpr services%'
   OR account_name ILIKE '%peak exterior%'
   OR account_name ILIKE '%fl exterior interior%'
   OR account_name ILIKE '%florida exterior%'
   OR account_name ILIKE '%dw restorations%'
   OR account_name ILIKE '%dw restoration%'
   OR account_name ILIKE '%alo general contractor%'
   OR account_name ILIKE '%skyland%'
   OR account_name ILIKE '%blue monkey%'
   OR account_name ILIKE '%blacktree%'
   OR account_name ILIKE '%black tree roofing%'
   OR account_name ILIKE '%rsa windows%'
   OR account_name ILIKE '%tekton%'
   OR account_name ILIKE '%flores roofing%'
   OR account_name ILIKE '%west coast roofing la%'
   OR account_name ILIKE '%higher elevation%'
   OR (
     account_name ILIKE '%rsa%'
     AND account_name ILIKE '%roofing%'
     AND account_name NOT ILIKE '%windows%'
   );
