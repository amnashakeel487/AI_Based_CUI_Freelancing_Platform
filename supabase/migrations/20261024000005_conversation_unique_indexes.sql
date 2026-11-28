-- ============================================================================
-- Migration: Conversation Duplicate Prevention
-- File:    supabase/migrations/20261024000005_conversation_unique_indexes.sql
-- Purpose: Add unique indexes to the conversations table to prevent:
--            1. Multiple conversations linked to the same project.
--            2. Multiple direct conversations between the same two users.
--
-- How to run:
--   Execute the full contents of this file once in the Supabase SQL editor.
--   Safe to run again — all statements are idempotent.
--
-- IMPORTANT: This migration first checks for existing duplicate data.
--   If duplicates exist, the relevant DO block raises a descriptive exception
--   and stops execution so no partial state is created.
--   Run the duplicate-detection queries below before executing the full file.
--
-- Duplicate-detection queries (run these first if you are unsure):
--
--   -- 1. Duplicate project conversations
--   SELECT project_id, count(*), array_agg(id) AS conversation_ids
--   FROM   conversations
--   WHERE  project_id IS NOT NULL
--   GROUP  BY project_id
--   HAVING count(*) > 1;
--
--   -- 2. Duplicate direct conversations (unordered participant pair)
--   SELECT
--     LEAST(client_id::text, freelancer_id::text)    AS canonical_a,
--     GREATEST(client_id::text, freelancer_id::text) AS canonical_b,
--     count(*),
--     array_agg(id) AS conversation_ids
--   FROM   conversations
--   WHERE  project_id IS NULL
--   GROUP  BY canonical_a, canonical_b
--   HAVING count(*) > 1;
--
-- If either query returns rows, resolve the duplicates first (see README).
-- ============================================================================

-- ── Index 1: One conversation per project ────────────────────────────────────
-- Prevents a second conversation being inserted for a project that already
-- has one.  The SELECT-before-INSERT guard in messages.py is sufficient for
-- normal traffic, but the index is the only protection against concurrent
-- race conditions.

DO $$
BEGIN
  -- Step 1: Refuse to create the index if duplicate project conversations
  -- already exist.  Failing loudly is safer than silently skipping.
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE  tablename = 'conversations'
      AND  indexname = 'conversations_project_idx'
  ) THEN

    IF (
      SELECT count(*) FROM (
        SELECT project_id
        FROM   conversations
        WHERE  project_id IS NOT NULL
        GROUP  BY project_id
        HAVING count(*) > 1
      ) AS dupes
    ) > 0 THEN
      RAISE EXCEPTION
        'conversations_project_idx cannot be created: duplicate project '
        'conversations exist.  Run: '
        'SELECT project_id, count(*), array_agg(id) AS ids '
        'FROM conversations WHERE project_id IS NOT NULL '
        'GROUP BY project_id HAVING count(*) > 1; '
        'to identify them, then delete the duplicates manually and re-run.';
    END IF;

    -- Step 2: Create the partial unique index.
    CREATE UNIQUE INDEX conversations_project_idx
      ON conversations (project_id)
      WHERE project_id IS NOT NULL;

    RAISE NOTICE 'Created index conversations_project_idx.';

  ELSE
    RAISE NOTICE 'Index conversations_project_idx already exists — skipped.';
  END IF;
END $$;


-- ── Index 2: One direct conversation per unordered participant pair ───────────
-- Uses LEAST/GREATEST on the UUID columns cast to text so that (A, B) and
-- (B, A) produce the same canonical key.  This covers all future direct
-- (non-project) conversations.  There are currently no direct conversations
-- in the database, so no duplicate data can violate this index today.
--
-- PostgreSQL supports functional unique indexes on arbitrary expressions.
-- The cast to text is required because LEAST/GREATEST on UUID values returns
-- UUID, and the index expression needs a stable, sortable type.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE  tablename = 'conversations'
      AND  indexname = 'conversations_direct_pair_idx'
  ) THEN

    -- No duplicate-detection check is strictly necessary because there are
    -- currently zero rows with project_id IS NULL (no direct conversations
    -- exist yet).  The check is included anyway for defensive safety.
    IF (
      SELECT count(*) FROM (
        SELECT
          LEAST(client_id::text, freelancer_id::text)    AS a,
          GREATEST(client_id::text, freelancer_id::text) AS b
        FROM   conversations
        WHERE  project_id IS NULL
        GROUP  BY a, b
        HAVING count(*) > 1
      ) AS dupes
    ) > 0 THEN
      RAISE EXCEPTION
        'conversations_direct_pair_idx cannot be created: duplicate direct '
        'conversations exist for the same participant pair.  Run: '
        'SELECT LEAST(client_id::text, freelancer_id::text) AS a, '
        'GREATEST(client_id::text, freelancer_id::text) AS b, '
        'count(*), array_agg(id) AS ids '
        'FROM conversations WHERE project_id IS NULL '
        'GROUP BY a, b HAVING count(*) > 1; '
        'to identify them, then delete the duplicates manually and re-run.';
    END IF;

    CREATE UNIQUE INDEX conversations_direct_pair_idx
      ON conversations (
          LEAST(client_id::text, freelancer_id::text),
          GREATEST(client_id::text, freelancer_id::text)
      )
      WHERE project_id IS NULL;

    RAISE NOTICE 'Created index conversations_direct_pair_idx.';

  ELSE
    RAISE NOTICE 'Index conversations_direct_pair_idx already exists — skipped.';
  END IF;
END $$;
