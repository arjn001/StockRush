const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { leaderboardQuery } = require('../validation/groupSchemas');
const { getLeaderboard } = require('../controllers/leaderboardController');

// Optional ?group=<uuid> selects a per-group leaderboard scope.
router.get(
  '/',
  authMiddleware,
  validate({ query: leaderboardQuery }),
  getLeaderboard
);

module.exports = router;