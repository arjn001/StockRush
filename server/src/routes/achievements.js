const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getUserXPSummary, getUserAchievements } = require('../services/xpService');

router.use(authMiddleware);

// GET /api/v1/achievements/summary
// Returns current XP, level, label, progress to next level, and recent XP events.
router.get('/summary', async (req, res, next) => {
  try {
    const summary = await getUserXPSummary(req.user.id);
    res.json({ summary });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/achievements
// Returns all achievements earned by the authenticated user.
router.get('/', async (req, res, next) => {
  try {
    const achievements = await getUserAchievements(req.user.id);
    res.json({ achievements });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
