-- ============================================================================
-- Add client-specific profile fields to `profiles` table
-- Additive migration — safe for existing users and records.
-- ============================================================================

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS client_type TEXT
    CHECK (client_type IN ('Individual', 'Student project team', 'Organization'));

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS organization_name TEXT;

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS preferred_categories TEXT[] DEFAULT '{}';
