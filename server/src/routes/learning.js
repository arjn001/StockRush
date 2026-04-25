const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const learningController = require('../controllers/learningController');
const xpService = require('../services/xpService');

router.use(authMiddleware);

router.get('/external-resources', learningController.getExternalResources);
router.post('/external-resources/review', learningController.reviewExternalResource);

// POST /api/v1/learning/complete — awards 25 XP for completing a lesson
router.post('/complete', async (req, res, next) => {
  try {
    // lessonId from the client is a slug string, not a UUID — pass null for the reference_id column
    const result = await xpService.awardLessonXP(req.user.id, null);
    res.json({ xp: result.xp, level: result.level });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
