const db = require('../config/db');

const XP_PER_TRADE = 10;
const XP_PER_LESSON = 25;
const XP_PER_ARTICLE_READ = 10;

// Weekly leaderboard rank → XP tier. Top three are headline-worthy;
// the long tail still gets a small participation bump.
const _xpForLeaderboardRank = (rank) => {
  if (rank === 1) return 100;
  if (rank === 2) return 60;
  if (rank === 3) return 40;
  if (rank >= 4 && rank <= 10) return 20;
  return 10;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v) => typeof v === 'string' && UUID_RE.test(v);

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

// Insert one xp_events row, bump users.xp, sync level — all in the caller's
// transaction. When sourceKey is set, the partial unique index on
// (user_id, event_type, source_key) collapses repeat / concurrent awards
// into a single row: duplicates return { awarded: false } and do NOT
// increment XP. NULL sourceKey preserves the legacy non-idempotent path.
const _recordXPEvent = async (client, userId, eventType, amount, opts = {}) => {
  const { referenceId = null, sourceKey = null } = opts;

  const insertResult = await client.query(
    `INSERT INTO xp_events (user_id, event_type, xp_awarded, reference_id, source_key)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, event_type, source_key) WHERE source_key IS NOT NULL
     DO NOTHING
     RETURNING id`,
    [userId, eventType, amount, referenceId, sourceKey]
  );

  if (insertResult.rows.length === 0) {
    const { rows } = await client.query(
      'SELECT xp, level FROM users WHERE id = $1',
      [userId]
    );
    return { awarded: false, newXp: rows[0].xp, newLevel: rows[0].level, leveledUp: false };
  }

  const { rows: before } = await client.query(
    'SELECT level FROM users WHERE id = $1',
    [userId]
  );

  await client.query(
    'UPDATE users SET xp = xp + $1 WHERE id = $2',
    [amount, userId]
  );
  await _syncLevel(client, userId);

  const { rows: after } = await client.query(
    'SELECT xp, level FROM users WHERE id = $1',
    [userId]
  );

  return {
    awarded: true,
    newXp: after[0].xp,
    newLevel: after[0].level,
    leveledUp: after[0].level > before[0].level,
  };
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
// so XP failures never roll back a successful trade. Idempotent on tradeId
// via the (user_id, event_type, source_key) partial unique index.
const awardTradeXP = async (userId, tradeId, tradeTotal) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const recorded = await _recordXPEvent(
      client,
      userId,
      'trade_completed',
      XP_PER_TRADE,
      { referenceId: tradeId, sourceKey: tradeId == null ? null : String(tradeId) }
    );

    if (recorded.awarded) {
      await _checkTradeAchievements(client, userId, tradeTotal);
      await _syncLevel(client, userId);
    }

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
// lessonId may be a UUID (stored as reference_id) or a slug (source_key only).
// When lessonId is non-null the call is idempotent on (user, lesson).
const awardLessonXP = async (userId, lessonId = null) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const recorded = await _recordXPEvent(
      client,
      userId,
      'lesson_completed',
      XP_PER_LESSON,
      {
        referenceId: isUuid(lessonId) ? lessonId : null,
        sourceKey: lessonId == null ? null : String(lessonId),
      }
    );

    if (recorded.awarded) {
      const { rows } = await client.query(
        `SELECT COUNT(*) FROM xp_events
         WHERE user_id = $1 AND event_type = 'lesson_completed'`,
        [userId]
      );
      const lessonCount = parseInt(rows[0].count, 10);

      if (lessonCount === 1) await _grantAchievement(client, userId, 'first_lesson');
      if (lessonCount === 5) await _grantAchievement(client, userId, 'five_lessons');

      await _syncLevel(client, userId);
    }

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

// Award XP the first time a user opens an approved article. Idempotent on
// (user, articleUrl) — repeat clicks return { awarded: false }. articleTitle
// is accepted for caller convenience but not persisted by xp_events.
const awardArticleReadXP = async (userId, articleUrl, _articleTitle = null) => {
  if (!articleUrl) {
    throw new Error('awardArticleReadXP requires articleUrl');
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const recorded = await _recordXPEvent(
      client,
      userId,
      'article_read',
      XP_PER_ARTICLE_READ,
      { sourceKey: String(articleUrl) }
    );

    const finalResult = await client.query(
      'SELECT xp, level FROM users WHERE id = $1',
      [userId]
    );

    await client.query('COMMIT');
    return { ...finalResult.rows[0], awarded: recorded.awarded };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// Award weekly leaderboard rank XP for one (user, scope, week) tuple.
// scope is 'global' or '<groupId>'; isoWeek is the ISO week token (e.g.
// '2026-W17'). The (scope:isoWeek) sourceKey makes the cron safely re-runnable.
const awardLeaderboardRankXP = async (userId, scope, rank, isoWeek) => {
  if (!scope || !isoWeek) {
    throw new Error('awardLeaderboardRankXP requires scope and isoWeek');
  }
  if (!Number.isInteger(rank) || rank < 1) {
    throw new Error('awardLeaderboardRankXP requires a positive integer rank');
  }

  const amount = _xpForLeaderboardRank(rank);
  const sourceKey = `${scope}:${isoWeek}`;

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const recorded = await _recordXPEvent(
      client,
      userId,
      'leaderboard_rank_weekly',
      amount,
      { sourceKey }
    );

    const finalResult = await client.query(
      'SELECT xp, level FROM users WHERE id = $1',
      [userId]
    );

    await client.query('COMMIT');
    return { ...finalResult.rows[0], awarded: recorded.awarded, amount };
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

module.exports = {
  awardTradeXP,
  awardLessonXP,
  awardArticleReadXP,
  awardLeaderboardRankXP,
  getUserXPSummary,
  getUserAchievements,
};
