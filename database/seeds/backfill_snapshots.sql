-- Backfill Historical Portfolio Snapshots
-- =========================================
-- Run this script ONCE on the live database to populate 14 days of snapshot
-- history for every existing user. It reads real balances and real holdings
-- so no data is wiped and no accounts are touched.
--
-- Safe to re-run — ON CONFLICT updates instead of duplicating.
--
-- Docker run command:
--   docker exec -i stockrush-postgres psql -U postgres -d stockrush < database/seeds/backfill_snapshots.sql

INSERT INTO portfolio_snapshots (user_id, total_value, snapshot_date)
SELECT
  u.id,
  -- Cash balance stays fixed. Only the invested portion is varied by the
  -- day factor to simulate realistic market movement over the past 14 days.
  -- Users with no holdings (cost_basis = 0) will simply get a flat line.
  ROUND(
    u.balance + COALESCE(SUM(p.quantity * p.avg_buy_price), 0) * day_factor.factor,
    2
  ) AS total_value,
  day_factor.snapshot_date

FROM users u
LEFT JOIN portfolios p ON p.user_id = u.id

-- Each row here is one past day + a variation multiplier applied to the
-- holdings portion of the portfolio value.
-- Day 1 (yesterday) = factor 1.000, meaning yesterday reflects true cost basis.
-- Earlier days simulate gradual market movement leading up to now.
CROSS JOIN (VALUES
  (CURRENT_DATE - INTERVAL '14 days', 0.970),
  (CURRENT_DATE - INTERVAL '13 days', 0.982),
  (CURRENT_DATE - INTERVAL '12 days', 0.991),
  (CURRENT_DATE - INTERVAL '11 days', 1.008),
  (CURRENT_DATE - INTERVAL '10 days', 1.024),
  (CURRENT_DATE - INTERVAL '9 days',  1.015),
  (CURRENT_DATE - INTERVAL '8 days',  0.996),
  (CURRENT_DATE - INTERVAL '7 days',  1.003),
  (CURRENT_DATE - INTERVAL '6 days',  1.011),
  (CURRENT_DATE - INTERVAL '5 days',  1.005),
  (CURRENT_DATE - INTERVAL '4 days',  0.994),
  (CURRENT_DATE - INTERVAL '3 days',  1.002),
  (CURRENT_DATE - INTERVAL '2 days',  1.008),
  (CURRENT_DATE - INTERVAL '1 day',   1.000)
) AS day_factor(snapshot_date, factor)

GROUP BY u.id, u.balance, day_factor.snapshot_date, day_factor.factor

ON CONFLICT (user_id, snapshot_date)
DO UPDATE SET total_value = EXCLUDED.total_value;
