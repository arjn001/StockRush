/**
 * Leaderboard Controller
 * Queries leaderboard_mv (REFRESHed CONCURRENTLY per request). When
 * ?group=<uuid> is provided, delegates to groupService for a per-group
 * ranking by % return against the group's own starting_balance. When
 * ?filter=daily|weekly is provided, delegates to leaderboardService for
 * a live windowed ranking; all-time stays on leaderboard_mv.
 * Author: Aleena (STOCK-128)
 * Co-author: Nikola (STOCK-197)
 */

const db = require('../config/db');
const groupService = require('../services/groupService');
const leaderboardService = require('../services/leaderboardService');

const getLeaderboard = async (req, res, next) => {
  try {
    if (req.query.group) {
      // Membership boundary lives in groupService.getGroup (403 / 404).
      // The `filter` query is ignored when `group` is set — the group view
      // shows the latest snapshot only.
      await groupService.getGroup(req.query.group, req.user.id);
      const leaderboard = await groupService.getGroupLeaderboard(req.query.group);
      return res.json({ leaderboard });
    }

    if (req.query.filter === 'daily' || req.query.filter === 'weekly') {
      const leaderboard = await leaderboardService.getWindowedLeaderboard(req.query.filter);
      return res.json({ leaderboard });
    }

    await db.query('REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_mv');

    const result = await db.query(
      `SELECT
         rank,
         username,
         display_name,
         total_value,
         starting_balance,
         return_pct,
         total_trades,
         win_rate
       FROM leaderboard_mv
       ORDER BY rank`
    );

    return res.json({ leaderboard: result.rows });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getLeaderboard };