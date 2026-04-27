/**
 * Mailer dispatcher
 * Single send() entry point that delegates to the configured adapter.
 * Adapter selected from MAILER_PROVIDER env var (default 'devlog').
 *
 * Author: Nikola Markovic
 * Ticket: STOCK-190
 */

const devLogAdapter = require('./devLogAdapter');
const resendAdapter = require('./resendAdapter');

const send = async ({ to, subject, html, text } = {}) => {
  if (!to || !subject || !html) {
    throw new Error('mailer.send requires { to, subject, html }');
  }

  const provider = process.env.MAILER_PROVIDER || 'devlog';
  const payload = { to, subject, html, text: text ?? '' };

  if (provider === 'devlog') return devLogAdapter.send(payload);
  if (provider === 'resend') return resendAdapter.send(payload);

  throw new Error(`Mailer provider "${provider}" is not implemented`);
};

module.exports = { send };
