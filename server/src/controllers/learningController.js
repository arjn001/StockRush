const logger = require('../config/logger');
const externalLearningService = require('../services/externalLearningService');
const db = require('../config/db');

async function getModeratorUsername(userId) {
  const result = await db.query('SELECT username FROM users WHERE id = $1', [userId]);
  const username = result.rows[0]?.username;
  return username === 'admin' ? username : null;
}

const getExternalResources = async (req, res) => {
  try {
    const focus = typeof req.query.focus === 'string' ? req.query.focus : '';
    const resources = await externalLearningService.fetchExternalResources(focus);
    return res.json({ resources });
  } catch (error) {
    logger.error({ error: error.message }, 'External learning resources error');
    return res.status(500).json({ error: 'Failed to fetch external learning resources' });
  }
};

const reviewExternalResource = async (req, res) => {
  try {
    const moderatorUsername = await getModeratorUsername(req.user.id);
    if (!moderatorUsername) {
      return res.status(403).json({ error: 'Moderator access required' });
    }

    const { resourceId, articleUrl, status } = req.body;
    if (!resourceId || !articleUrl || !['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'resourceId, articleUrl, and valid status are required' });
    }

    const review = await externalLearningService.setModerationState(
      resourceId,
      articleUrl,
      status,
      moderatorUsername
    );

    return res.json({ review });
  } catch (error) {
    logger.error({ error: error.message }, 'External learning review error');
    return res.status(500).json({ error: 'Failed to review external resource' });
  }
};

module.exports = {
  getExternalResources,
  reviewExternalResource,
};
