/**
 * Add alert_direction and triggered_at columns to watchlists table.
 * Supports directional price alerts with one-shot trigger semantics.
 */

ALTER TABLE watchlists
  ADD COLUMN alert_direction VARCHAR(5)
    CHECK (alert_direction IN ('above', 'below')),
  ADD COLUMN triggered_at TIMESTAMP WITH TIME ZONE;

-- Partial index: only active (untriggered) alerts with a set price.
-- Speeds up the alertService cold-load and per-tick check queries.
CREATE INDEX idx_watchlists_active_alerts
  ON watchlists (symbol)
  WHERE alert_price IS NOT NULL AND triggered_at IS NULL;
