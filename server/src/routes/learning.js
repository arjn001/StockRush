const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const learningController = require('../controllers/learningController');
const { queryRAG } = require('../services/ragService');

router.use(authMiddleware);

router.get('/external-resources', learningController.getExternalResources);
router.post('/external-resources/review', learningController.reviewExternalResource);

// RAG search endpoint
router.post('/search', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const result = await queryRAG(query);
    res.json(result);
  } catch (error) {
    console.error('Error in RAG search:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;