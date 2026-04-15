-- Migration: 005_create_leaderboard_view.sql
-- Description: Creates leaderboard materialized view calculating return %, total trades, and win rate per user
-- Author: Aleena
-- STOCK-128

CREATE MATERIALIZED VIEW IF NOT EXISTS leaderboard_mv AS
WITH latest_snapshot AS (
  -- Most recent portfolio value snapshot per user
  SELECT DISTINCT ON (user_id)
    user_id,
    total_value
  FROM portfolio_snapshots
  ORDER BY user_id, snapshot_date DESC
),
trade_stats AS (
  -- Total number of trades (buys + sells) per user
  SELECT
    user_id,
    COUNT(*) AS total_trades
  FROM trades
  GROUP BY user_id
),
win_rate_cte AS (
  -- Win rate: % of current portfolio positions where live price > avg buy price (in the green)
  -- Requires market_data to be populated (STOCK-155); shows 0 until then
  SELECT
    p.user_id,
    ROUND(
      COUNT(CASE WHEN md.price > p.avg_buy_price THEN 1 END)::numeric * 100.0
      / NULLIF(COUNT(p.symbol), 0),
      1
    ) AS win_rate
  FROM portfolios p
  LEFT JOIN market_data md ON md.symbol = p.symbol
  GROUP BY p.user_id
)
SELECT
  u.id,
  u.username,
  u.display_name,
  COALESCE(ls.total_value, u.balance) AS total_value,
  10000.00::numeric                   AS starting_balance,
  ROUND(
    ((COALESCE(ls.total_value, u.balance) - 10000.00) / 10000.00 * 100)::numeric,
    2
  )                                   AS return_pct,
  COALESCE(ts.total_trades, 0)        AS total_trades,
  COALESCE(wr.win_rate, 0)            AS win_rate,
  RANK() OVER (
    ORDER BY COALESCE(ls.total_value, u.balance) DESC
  )                                   AS rank
FROM users u
LEFT JOIN latest_snapshot ls ON ls.user_id = u.id
LEFT JOIN trade_stats ts    ON ts.user_id  = u.id
LEFT JOIN win_rate_cte wr   ON wr.user_id  = u.id
ORDER BY rank;

-- Required for REFRESH MATERIALIZED VIEW CONCURRENTLY (needs a unique column)
CREATE UNIQUE INDEX idx_leaderboard_mv_id ON leaderboard_mv(id);

-- Fast rank-order queries
CREATE INDEX idx_leaderboard_mv_rank ON leaderboard_mv(rank);
