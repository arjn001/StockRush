const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const learningController = require('../controllers/learningController');

router.use(authMiddleware);

router.get('/external-resources', learningController.getExternalResources);
router.post('/external-resources/review', learningController.reviewExternalResource);

module.exports = router;
