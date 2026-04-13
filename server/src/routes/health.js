const express = require('express');
const router = express.Router();
const healthController = require('../controllers/healthController');

// Liveness probe - is the app alive?
router.get('/health', healthController.health);

// Readiness probe - is the app ready to serve requests?
router.get('/ready', healthController.ready);

module.exports = router;