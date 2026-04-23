const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { registerBody, loginBody } = require('../validation/authSchemas');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', validate({ body: registerBody }), authController.register);
router.post('/login', validate({ body: loginBody }), authController.login);
router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.get('/me', authMiddleware, authController.me);

// User preferences — STOCK-159
router.get('/me/preferences', authMiddleware, authController.getMyPreferences);
router.patch('/me/preferences', authMiddleware, authController.updateMyPreferences);

module.exports = router;