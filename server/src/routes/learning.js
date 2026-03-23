const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const learningController = require('../controllers/learningController');

router.use(authMiddleware);

router.get('/external-resources', learningController.getExternalResources);

module.exports = router;
