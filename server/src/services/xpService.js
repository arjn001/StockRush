const db = require('../config/db');

const XP_PER_TRADE = 10;
const XP_PER_LESSON = 25;

// ─── Internal helpers ─────────────────────────────────────────────────────────

// Grant an achievement (by key) to a user. If already earned, does nothing.
// Awards bonus XP defined in the achievements table.
// Must be called inside an open transaction (client parameter).
const _grantAchievement = async (client, userId, achievementKey) => {
  const achResult = await client.query(
    'SELECT id, xp_reward FROM achievements WHERE key = $1',
    [achievementKey]
  );
  if (achResult.rows.length === 0) return;

  const { id: achievementId, xp_reward: xpReward } = achResult.rows[0];

  const inserted = await client.query(
    `INSERT INTO user_achievements (user_id, achievement_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, achievement_id) DO NOTHING
     RETURNING id`,
    [userId, achievementId]
  );

  if (inserted.rows.length === 0) return; // already earned

  if (xpReward > 0) {
    await client.query(
      `INSERT INTO xp_events (user_id, event_type, xp_awarded, reference_id)
       VALUES ($1, 'achievement_unlocked', $2, $3)`,
      [userId, xpReward, achievementId]
    );
    await client.query(
      'UPDATE users SET xp = xp + $1 WHERE id = $2',
      [xpReward, userId]
    );
  }
};

// Recalculate and persist the user's level based on their current total XP.
const _syncLevel = async (client, userId) => {
  const { rows } = await client.query('SELECT xp FROM users WHERE id = $1', [userId]);
  const xp = rows[0].xp;

  const levelResult = await client.query(
    `SELECT level FROM level_thresholds
     WHERE xp_required <= $1
     ORDER BY level DESC
     LIMIT 1`,
    [xp]
  );

  if (levelResult.rows.length > 0) {
    await client.query(
      'UPDATE users SET level = $1 WHERE id = $2',
      [levelResult.rows[0].level, userId]
    );
  }
};

// Check and grant all trade-related achievements for a user.
const _checkTradeAchievements = async (client, userId, tradeTotal) => {
  const [countResult, holdingsResult] = await Promise.all([
    client.query('SELECT COUNT(*) FROM trades WHERE user_id = $1', [userId]),
    client.query('SELECT COUNT(DISTINCT symbol) AS symbols FROM portfolios WHERE user_id = $1', [userId]),
  ]);

  const tradeCount = parseInt(countResult.rows[0].count, 10);
  const uniqueSymbols = parseInt(holdingsResult.rows[0].symbols, 10);

  const toGrant = [];
  if (tradeCount === 1)                    toGrant.push('first_trade');
  if (tradeCount === 10)                   toGrant.push('ten_trades');
  if (tradeCount === 50)                   toGrant.push('fifty_trades');
  if (parseFloat(tradeTotal) >= 1000)      toGrant.push('high_roller');
  if (uniqueSymbols >= 5)                  toGrant.push('diversified');

  for (const key of toGrant) {
    await _grantAchievement(client, userId, key);
  }
};

// ─── Public API ───────────────────────────────────────────────────────────────

// Award XP for a completed trade and check related achievements.
// Called after the trade transaction commits — runs in its own transaction
// so XP failures never roll back a successful trade.
const awardTradeXP = async (userId, tradeId, tradeTotal) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO xp_events (user_id, event_type, xp_awarded, reference_id)
       VALUES ($1, 'trade_completed', $2, $3)`,
      [userId, XP_PER_TRADE, tradeId]
    );
    await client.query(
      'UPDATE users SET xp = xp + $1 WHERE id = $2',
      [XP_PER_TRADE, userId]
    );

    await _checkTradeAchievements(client, userId, tradeTotal);
    await _syncLevel(client, userId);

    const finalResult = await client.query(
      'SELECT xp, level FROM users WHERE id = $1',
      [userId]
    );

    await client.query('COMMIT');
    return finalResult.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// Award XP for completing a learning lesson and check related achievements.
// lessonId is optional — pass the external resource ID or URL hash if available.
const awardLessonXP = async (userId, lessonId = null) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO xp_events (user_id, event_type, xp_awarded, reference_id)
       VALUES ($1, 'lesson_completed', $2, $3)`,
      [userId, XP_PER_LESSON, lessonId]
    );
    await client.query(
      'UPDATE users SET xp = xp + $1 WHERE id = $2',
      [XP_PER_LESSON, userId]
    );

    // Count total lessons completed by this user
    const { rows } = await client.query(
      `SELECT COUNT(*) FROM xp_events
       WHERE user_id = $1 AND event_type = 'lesson_completed'`,
      [userId]
    );
    const lessonCount = parseInt(rows[0].count, 10);

    if (lessonCount === 1)  await _grantAchievement(client, userId, 'first_lesson');
    if (lessonCount === 5)  await _grantAchievement(client, userId, 'five_lessons');

    await _syncLevel(client, userId);

    const finalResult = await client.query(
      'SELECT xp, level FROM users WHERE id = $1',
      [userId]
    );

    await client.query('COMMIT');
    return finalResult.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// Returns current XP, level, label, progress to next level, and recent events.
const getUserXPSummary = async (userId) => {
  const [userResult, nextLevelResult, recentResult] = await Promise.all([
    db.query(
      `SELECT u.xp, u.level, lt.label, lt.xp_required AS current_level_xp
       FROM users u
       JOIN level_thresholds lt ON lt.level = u.level
       WHERE u.id = $1`,
      [userId]
    ),
    db.query(
      `SELECT xp_required AS next_level_xp, level AS next_level, label AS next_label
       FROM level_thresholds
       WHERE level = (SELECT level + 1 FROM users WHERE id = $1)`,
      [userId]
    ),
    db.query(
      `SELECT event_type, xp_awarded, created_at
       FROM xp_events
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [userId]
    ),
  ]);

  if (userResult.rows.length === 0) return null;

  const { xp, level, label, current_level_xp } = userResult.rows[0];
  const next = nextLevelResult.rows[0] ?? null;

  const xpIntoCurrentLevel = xp - current_level_xp;
  const xpNeededForNext = next ? next.next_level_xp - current_level_xp : null;
  const progressPct = xpNeededForNext
    ? Math.min(100, Math.round((xpIntoCurrentLevel / xpNeededForNext) * 100))
    : 100;

  return {
    xp,
    level,
    label,
    next_level: next?.next_level ?? null,
    next_level_label: next?.next_label ?? null,
    xp_to_next_level: next ? next.next_level_xp - xp : 0,
    progress_pct: progressPct,
    recent_events: recentResult.rows,
  };
};

// Returns all achievements earned by the user, with full achievement details.
const getUserAchievements = async (userId) => {
  const { rows } = await db.query(
    `SELECT a.key, a.name, a.description, a.xp_reward, a.icon, ua.awarded_at
     FROM user_achievements ua
     JOIN achievements a ON a.id = ua.achievement_id
     WHERE ua.user_id = $1
     ORDER BY ua.awarded_at DESC`,
    [userId]
  );
  return rows;
};

module.exports = { awardTradeXP, awardLessonXP, getUserXPSummary, getUserAchievements };
