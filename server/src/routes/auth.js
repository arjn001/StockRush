const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', authMiddleware, authController.me);

// User preferences — STOCK-159
router.get('/me/preferences', authMiddleware, authController.getMyPreferences);
router.patch('/me/preferences', authMiddleware, authController.updateMyPreferences);

module.exports = router;