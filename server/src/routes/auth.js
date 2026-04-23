const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { registerBody, loginBody } = require('../validation/authSchemas');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, validate({ body: registerBody }), authController.register);
router.post('/login', authLimiter, validate({ body: loginBody }), authController.login);
router.get('/me', authMiddleware, authController.me);

// User preferences — STOCK-159
router.get('/me/preferences', authMiddleware, authController.getMyPreferences);
router.patch('/me/preferences', authMiddleware, authController.updateMyPreferences);

module.exports = router;