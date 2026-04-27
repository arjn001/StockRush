/**
 * Resend mailer adapter
 * Calls the Resend HTTP API to send transactional email.
 * Reads RESEND_API_KEY and MAILER_FROM from env on each send;
 * surfaces any failure as HttpError(MAILER_FAILED) so callers can try/log.
 *
 * Author: Nikola Markovic
 * Ticket: STOCK-190
 */

const axios = require('axios');
const { HttpError, ErrorCodes } = require('../../utils/errors');

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

const send = async ({ to, subject, html, text }) => {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAILER_FROM;

  if (!apiKey) {
    throw new HttpError(500, ErrorCodes.MAILER_FAILED, 'RESEND_API_KEY is not configured');
  }
  if (!from) {
    throw new HttpError(500, ErrorCodes.MAILER_FAILED, 'MAILER_FROM is not configured');
  }

  try {
    const response = await axios.post(
      RESEND_ENDPOINT,
      { from, to, subject, html, text },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return { messageId: response.data?.id ?? null };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    const status = err.response?.status ?? 500;
    const detail = err.response?.data?.message ?? err.message;
    throw new HttpError(status, ErrorCodes.MAILER_FAILED, `Resend send failed: ${detail}`);
  }
};

module.exports = { send };
