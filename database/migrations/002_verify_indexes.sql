-- Migration: 002_verify_indexes.sql
-- Description: Verify and add any missing indexes for query performance
-- Author: Angelica
-- Date: 2026-03-04

-- Watchlists index (missing from 001)
CREATE INDEX IF NOT EXISTS idx_watchlists_user_id ON watchlists(user_id);

-- Trades indexes for filtering and history queries
CREATE INDEX IF NOT EXISTS idx_trades_executed_at ON trades(executed_at);
CREATE INDEX IF NOT EXISTS idx_trades_symbol ON trades(symbol);
CREATE INDEX IF NOT EXISTS idx_trades_side ON trades(side); 

-- Portfolio snapshots index for performance endpoint
CREATE INDEX IF NOT EXISTS idx_snapshots_date ON portfolio_snapshots(snapshot_date);

-- Portfolios index for symbol lookups
CREATE INDEX IF NOT EXISTS idx_portfolios_symbol ON portfolios(symbol);
```