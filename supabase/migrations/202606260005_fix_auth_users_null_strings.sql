-- Fix seeded auth users: GoTrue requires empty strings, not NULL, on token columns.
UPDATE auth.users SET
  confirmation_token = COALESCE(confirmation_token, ''),
  recovery_token = COALESCE(recovery_token, ''),
  email_change_token_new = COALESCE(email_change_token_new, ''),
  email_change = COALESCE(email_change, ''),
  email_change_token_current = COALESCE(email_change_token_current, ''),
  reauthentication_token = COALESCE(reauthentication_token, ''),
  is_sso_user = COALESCE(is_sso_user, false),
  is_anonymous = COALESCE(is_anonymous, false)
WHERE email IN (
  'muhammad@juggernautmarketing.com',
  'khyle@juggernautmarketing.com',
  'melvin@juggernautmarketing.com'
);
