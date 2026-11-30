-- ============================================================================
-- Protect `profiles.role` from direct modification by authenticated users
-- Additive migration — preserves existing RLS policies, triggers, and data.
-- ============================================================================

CREATE OR REPLACE FUNCTION prevent_profiles_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow ordinary profile updates when role is omitted or unchanged
  IF NEW.role IS NOT DISTINCT FROM OLD.role THEN
    RETURN NEW;
  END IF;

  -- Allow trusted backend (service_role) and database administrators
  IF current_user IN ('service_role', 'postgres', 'supabase_admin')
     OR auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Block direct PostgREST attempts by authenticated/anon users to change role
  RAISE EXCEPTION 'Permission denied: users cannot modify profiles.role'
    USING ERRCODE = '42501';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS protect_profiles_role_change ON profiles;

CREATE TRIGGER protect_profiles_role_change
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION prevent_profiles_role_change();
