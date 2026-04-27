/**
 * Dev-log mailer adapter
 * Writes the email payload to pino and returns a synthetic messageId.
 * Lets local dev + tests exercise email flows without an external SMTP / API.
 *
 * Author: Nikola Markovic
 * Ticket: STOCK-190
 */

const crypto = require('crypto');
const logger = require('../../config/logger');

const send = async ({ to, subject, html, text }) => {
  const messageId = `dev-${crypto.randomUUID()}`;
  logger.info(
    { messageId, to, subject, htmlLength: html.length, textLength: text.length },
    `[mailer:devlog] ${subject} -> ${to}`
  );
  return { messageId };
};

module.exports = { send };
