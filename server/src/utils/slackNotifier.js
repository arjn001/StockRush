const axios = require('axios');

const sendSlackAlert = async (message, severity = 'info') => {
  if (!process.env.SLACK_WEBHOOK_URL || process.env.MONITORING_ENABLED !== 'true') {
    return;
  }

  const colorMap = {
    critical: '#FF0000',
    warning: '#FFA500',
    info: '#0099FF',
    success: '#00FF00',
  };

  try {
    await axios.post(process.env.SLACK_WEBHOOK_URL, {
      attachments: [
        {
          color: colorMap[severity] || colorMap.info,
          title: `StockRush Alert - ${severity.toUpperCase()}`,
          text: message,
          ts: Math.floor(Date.now() / 1000),
          footer: 'StockRush Monitoring',
        },
      ],
    });
  } catch (error) {
    console.error('Failed to send Slack alert:', error.message);
  }
};

module.exports = { sendSlackAlert };
