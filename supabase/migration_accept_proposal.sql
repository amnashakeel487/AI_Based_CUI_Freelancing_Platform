-- ============================================================================
-- Migration: Atomic proposal acceptance
-- File: supabase/migration_accept_proposal.sql
-- Run once in the Supabase SQL editor.
-- Safe to run again (all statements use IF NOT EXISTS / OR REPLACE).
-- ============================================================================

-- ── 1. Partial unique index ──────────────────────────────────────────────────
-- Prevents more than one accepted bid per project at the database level.
-- Before adding it, check for existing violations:
--
--   SELECT project_id, count(*) FROM bids WHERE status = 'accepted'
--   GROUP BY project_id HAVING count(*) > 1;
--
-- If the above query returns any rows, resolve them before running this file.
--
-- The index is created conditionally so this script is idempotent.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'bids'
      AND indexname  = 'bids_one_accepted_per_project_idx'
  ) THEN
    -- Verify there are no existing duplicates before creating the index.
    -- If duplicates exist, this block raises an error and stops the migration.
    IF (
      SELECT count(*) FROM (
        SELECT project_id FROM bids
        WHERE status = 'accepted'
        GROUP BY project_id
        HAVING count(*) > 1
      ) AS dupes
    ) > 0 THEN
      RAISE EXCEPTION
        'Cannot create unique index: duplicate accepted bids exist. '
        'Run: SELECT project_id, count(*) FROM bids WHERE status = ''accepted'' '
        'GROUP BY project_id HAVING count(*) > 1; '
        'to identify affected projects, resolve the duplicates, then re-run this migration.';
    END IF;

    CREATE UNIQUE INDEX bids_one_accepted_per_project_idx
      ON bids (project_id)
      WHERE status = 'accepted';

    RAISE NOTICE 'Created partial unique index bids_one_accepted_per_project_idx.';
  ELSE
    RAISE NOTICE 'Index bids_one_accepted_per_project_idx already exists, skipping.';
  END IF;
END $$;


-- ── 2. accept_proposal() function ───────────────────────────────────────────
-- Atomically:
--   a) Locks the project row (serialises concurrent acceptance for same project)
--   b) Verifies the client owns the project
--   c) Verifies the target bid belongs to the project
--   d) Verifies no other bid is already accepted (belt-and-suspenders over index)
--   e) Verifies the target bid is pending
--   f) Marks the target bid accepted
--   g) Marks all other PENDING bids for this project rejected
--   h) Sets project status to in_progress
--   i) Returns the updated bid row
--
-- Parameters (all UUID / TEXT — matching actual column types):
--   p_bid_id       UUID   — the bid to accept
--   p_client_id    UUID   — must equal projects.client_id (from auth context)
--   p_response     TEXT   — optional message stored in bids.client_response
--
-- Returns: a single SETOF bids row (the accepted bid after update).
--
-- Error codes / messages the FastAPI layer handles:
--   P0001  — custom RAISE EXCEPTION (application-level validation)
--   23505  — unique_violation (concurrent accept slipped past the app check)
CREATE OR REPLACE FUNCTION accept_proposal(
  p_bid_id    UUID,
  p_client_id UUID,
  p_response  TEXT DEFAULT NULL
)
RETURNS SETOF bids
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_project_id  UUID;
  v_project_cid UUID;
  v_bid_status  TEXT;
  v_accepted_id UUID;
BEGIN
  -- ── Step 1: load bid and project_id ────────────────────────────────────────
  SELECT project_id, status
  INTO   v_project_id, v_bid_status
  FROM   bids
  WHERE  id = p_bid_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BID_NOT_FOUND: Bid % does not exist.', p_bid_id;
  END IF;

  -- ── Step 2: lock the project row (serialises concurrent requests) ──────────
  SELECT id, client_id
  INTO   v_project_id, v_project_cid
  FROM   projects
  WHERE  id = v_project_id
  FOR UPDATE;    -- row-level lock held until end of transaction

  -- ── Step 3: ownership check ────────────────────────────────────────────────
  IF v_project_cid IS DISTINCT FROM p_client_id THEN
    RAISE EXCEPTION 'NOT_OWNER: You do not own this project.';
  END IF;

  -- ── Step 4: verify bid belongs to this project (re-check after lock) ───────
  SELECT status
  INTO   v_bid_status
  FROM   bids
  WHERE  id = p_bid_id AND project_id = v_project_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BID_NOT_FOUND: Bid does not belong to this project.';
  END IF;

  -- ── Step 5: check no bid is already accepted (re-check under lock) ─────────
  SELECT id
  INTO   v_accepted_id
  FROM   bids
  WHERE  project_id = v_project_id
    AND  status     = 'accepted'
    AND  id        <> p_bid_id;    -- ignore if re-accepting same bid (idempotent guard)

  IF FOUND THEN
    RAISE EXCEPTION 'ALREADY_ACCEPTED: A proposal for this project has already been accepted (bid %).', v_accepted_id;
  END IF;

  -- ── Step 6: verify target bid is pending ───────────────────────────────────
  IF v_bid_status <> 'pending' THEN
    RAISE EXCEPTION 'BID_NOT_PENDING: Cannot accept a bid with status ''%''.', v_bid_status;
  END IF;

  -- ── Step 7: accept the target bid ──────────────────────────────────────────
  UPDATE bids
  SET    status          = 'accepted',
         client_response = p_response,
         updated_at      = NOW()
  WHERE  id = p_bid_id;

  -- ── Step 8: reject all other PENDING bids for this project ─────────────────
  UPDATE bids
  SET    status          = 'rejected',
         client_response = 'Another proposal was selected.',
         updated_at      = NOW()
  WHERE  project_id = v_project_id
    AND  id        <> p_bid_id
    AND  status     = 'pending';

  -- ── Step 9: move project to in_progress ────────────────────────────────────
  UPDATE projects
  SET    status     = 'in_progress',
         updated_at = NOW()
  WHERE  id = v_project_id;

  -- ── Step 10: return the updated accepted bid ────────────────────────────────
  RETURN QUERY
    SELECT * FROM bids WHERE id = p_bid_id;
END;
$$;

GRANT EXECUTE ON FUNCTION accept_proposal(UUID, UUID, TEXT) TO service_role;

DO $$ BEGIN RAISE NOTICE 'accept_proposal() function created/updated successfully.'; END $$;
