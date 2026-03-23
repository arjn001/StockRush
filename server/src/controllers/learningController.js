const externalLearningService = require('../services/externalLearningService');

const getExternalResources = async (req, res) => {
  try {
    const focus = typeof req.query.focus === 'string' ? req.query.focus : '';
    const resources = await externalLearningService.fetchExternalResources(focus);
    return res.json({ resources });
  } catch (error) {
    console.error('External learning resources error:', error.message);
    return res.status(500).json({ error: 'Failed to fetch external learning resources' });
  }
};

module.exports = {
  getExternalResources,
};
