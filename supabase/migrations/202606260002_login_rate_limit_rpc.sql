-- Login rate limiting RPC (no service role required on app server)
CREATE OR REPLACE FUNCTION public.check_login_rate_limit(
  p_email text,
  p_ip text,
  p_max_failures int DEFAULT 5,
  p_lockout_minutes int DEFAULT 15
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  failure_count int;
BEGIN
  SELECT COUNT(*)::int INTO failure_count
  FROM login_attempts
  WHERE success = false
    AND ip_address = p_ip
    AND email = lower(trim(p_email))
    AND created_at >= now() - (p_lockout_minutes || ' minutes')::interval;

  IF failure_count >= p_max_failures THEN
    RETURN jsonb_build_object('allowed', false, 'retry_after_minutes', p_lockout_minutes);
  END IF;

  RETURN jsonb_build_object('allowed', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.record_login_attempt(
  p_email text,
  p_ip text,
  p_success boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO login_attempts (email, ip_address, success)
  VALUES (lower(trim(p_email)), p_ip, p_success);
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_login_rate_limit(text, text, int, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_login_attempt(text, text, boolean) TO anon, authenticated;
