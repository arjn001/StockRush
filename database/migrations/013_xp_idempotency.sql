-- Migration 013: XP event idempotency (STOCK-191)
-- Adds source_key column and a partial unique index on
-- (user_id, event_type, source_key) so duplicate awards collapse
-- to a single event row. NULL source_key remains valid for legacy
-- rows and sources without a stable string key.
--
-- Author: Nikola Markovic

ALTER TABLE xp_events
  ADD COLUMN IF NOT EXISTS source_key VARCHAR(200);

CREATE UNIQUE INDEX IF NOT EXISTS ux_xp_events_user_event_source
  ON xp_events (user_id, event_type, source_key)
  WHERE source_key IS NOT NULL;
