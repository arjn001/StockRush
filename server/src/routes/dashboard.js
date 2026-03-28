/**
 * Dashboard Routes
 * GET /api/v1/dashboard/layout  — Get saved dashboard layout
 * PUT /api/v1/dashboard/layout  — Save dashboard layout
 * All routes protected by authMiddleware — JWT required.
 */

const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/layout', dashboardController.getLayout);
router.put('/layout', dashboardController.saveLayout);

module.exports = router;
