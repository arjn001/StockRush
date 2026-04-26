/**
 * Mailer dispatcher
 * Single send() entry point that delegates to the configured adapter.
 * Adapter selected from MAILER_PROVIDER env var (default 'devlog').
 *
 * Author: Nikola Markovic
 * Ticket: STOCK-190
 */

const devLogAdapter = require('./devLogAdapter');

const send = async ({ to, subject, html, text } = {}) => {
  if (!to || !subject || !html) {
    throw new Error('mailer.send requires { to, subject, html }');
  }

  const provider = process.env.MAILER_PROVIDER || 'devlog';

  if (provider === 'devlog') {
    return devLogAdapter.send({ to, subject, html, text: text ?? '' });
  }

  throw new Error(`Mailer provider "${provider}" is not implemented`);
};

module.exports = { send };
