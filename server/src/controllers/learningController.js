const learningService = require('../services/learningService');

const getExternalResources = async (_req, res) => {
  try {
    const resources = await learningService.getExternalResources();
    return res.json({ resources });
  } catch (error) {
    console.error('Learning resources error:', error.message);
    return res.status(500).json({ error: 'Failed to fetch learning resources' });
  }
};

module.exports = {
  getExternalResources,
};
