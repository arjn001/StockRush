-- Migration 008: XP and Achievement System Data Layer
-- Creates tables for tracking XP events, achievement definitions,
-- user-earned achievements, and level thresholds.

-- XP event log — every time a user earns XP, one row is inserted here.
-- reference_id points to the trade or achievement that triggered the award.
CREATE TABLE IF NOT EXISTS xp_events (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type   VARCHAR(50) NOT NULL,  -- 'trade_completed', 'achievement_unlocked', 'lesson_completed'
  xp_awarded   INTEGER NOT NULL CHECK (xp_awarded > 0),
  reference_id UUID,                  -- trade id, achievement id, etc.
  created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_xp_events_user_id ON xp_events(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_events_user_created ON xp_events(user_id, created_at DESC);

-- Achievement catalog — definitions seeded below.
CREATE TABLE IF NOT EXISTS achievements (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key         VARCHAR(100) UNIQUE NOT NULL,
  name        VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  xp_reward   INTEGER NOT NULL DEFAULT 0,
  icon        VARCHAR(50),
  created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Tracks which achievements each user has earned.
-- UNIQUE constraint prevents double-awarding.
CREATE TABLE IF NOT EXISTS user_achievements (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id),
  awarded_at     TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);

-- Level thresholds — defines how much total XP is required to reach each level.
CREATE TABLE IF NOT EXISTS level_thresholds (
  level        INTEGER PRIMARY KEY,
  xp_required  INTEGER NOT NULL,
  label        VARCHAR(100) NOT NULL
);

-- ─── Seed level thresholds ────────────────────────────────────────────────────
INSERT INTO level_thresholds (level, xp_required, label) VALUES
  (1,     0,     'Rookie'),
  (2,     100,   'Beginner'),
  (3,     300,   'Trader'),
  (4,     600,   'Analyst'),
  (5,     1000,  'Pro'),
  (6,     1750,  'Expert'),
  (7,     3000,  'Elite'),
  (8,     5000,  'Veteran'),
  (9,     8000,  'Master'),
  (10,    12000, 'Legend')
ON CONFLICT (level) DO NOTHING;

-- ─── Seed achievement catalog ─────────────────────────────────────────────────
INSERT INTO achievements (key, name, description, xp_reward, icon) VALUES
  ('first_trade',    'First Trade!',          'Execute your first paper trade.',                  50,  '🚀'),
  ('ten_trades',     'Active Trader',         'Complete 10 trades.',                              100, '📈'),
  ('fifty_trades',   'Trading Machine',       'Complete 50 trades.',                              200, '⚡'),
  ('high_roller',    'High Roller',           'Execute a single trade worth $1,000 or more.',     50,  '💰'),
  ('diversified',    'Diversified Portfolio', 'Hold 5 or more different symbols at once.',        100, '🌐'),
  ('first_lesson',   'Knowledge is Power',   'Read your first learning resource.',               25,  '📚'),
  ('five_lessons',   'Student of the Market','Read 5 learning resources.',                       75,  '🎓')
ON CONFLICT (key) DO NOTHING;
