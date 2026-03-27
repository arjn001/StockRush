const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getLeaderboard } = require('../controllers/leaderboardController');

// route to get leaderboard data
// uses auth middleware so only logged-in users can access
router.get('/', authMiddleware, getLeaderboard);

// export router so it can be used in main app
module.exports = router;