-- Migration: 006_add_performance_indexes.sql
-- Ticket: STOCK-156 — Add Database Indexes for Query Performance
-- Author: Aleena
-- Date: 2026-04-20
--
-- Why composite indexes matter over separate single-column indexes:
--   A query like WHERE user_id = $1 ORDER BY executed_at DESC can use a
--   composite index on (user_id, executed_at) in a single index scan.
--   With only separate indexes, PostgreSQL must choose one, then re-sort.
--   Composite indexes eliminate the re-sort step entirely.
--
-- Indexes already covered (no action needed):
--   portfolio_snapshots(user_id, snapshot_date) — idx_snapshots_user_date (migration 001)
--   portfolios(user_id, symbol)                 — implicit from UNIQUE(user_id, symbol)

-- ─── trades: composite index for user trade history ordered by time ───────────
-- Powers: getTradeFrequency(), trade history page
-- Query pattern: WHERE user_id = $1 ORDER BY executed_at DESC
-- DESC matches the natural sort order for "most recent trades first"
CREATE INDEX IF NOT EXISTS idx_trades_user_executed_at
  ON trades(user_id, executed_at DESC);

-- ─── trades: composite index for per-symbol trade history per user ────────────
-- Powers: filtering trade history by symbol (e.g. "show all AAPL trades")
-- Query pattern: WHERE user_id = $1 AND symbol = $2
CREATE INDEX IF NOT EXISTS idx_trades_user_symbol
  ON trades(user_id, symbol);

-- ─── market_data: index on last_updated for quality check queries ─────────────
-- Powers: runQualityCheck() stale data scan in marketSyncService
-- Query pattern: WHERE last_updated < NOW() - INTERVAL '30 minutes'
CREATE INDEX IF NOT EXISTS idx_market_data_last_updated
  ON market_data(last_updated);
