/**
 * Verification email template
 * Builds the transactional email that prompts a new user to verify
 * their address. Pure function: (user, verifyUrl) -> { subject, html, text }.
 *
 * Author: Nikola Markovic
 * Ticket: STOCK-190
 */

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const verificationEmail = (user, verifyUrl) => {
  const rawName = user?.display_name || user?.username || 'there';
  const name = escapeHtml(rawName);
  const url = String(verifyUrl ?? '');
  const safeUrl = escapeHtml(url);

  const subject = 'Verify your StockRush email';

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:8px;padding:32px;">
        <tr><td>
          <h1 style="margin:0 0 16px;font-size:22px;color:#111;">Welcome to StockRush, ${name}.</h1>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#333;">
            Confirm your email address so we can keep your account secure.
          </p>
          <p style="margin:0 0 24px;">
            <a href="${safeUrl}" style="display:inline-block;background:#0a7;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-size:15px;font-weight:600;">Verify email</a>
          </p>
          <p style="margin:0 0 8px;font-size:13px;color:#666;">Or paste this link in your browser:</p>
          <p style="margin:0;font-size:13px;color:#444;word-break:break-all;">${safeUrl}</p>
        </td></tr>
      </table>
      <p style="font-size:12px;color:#999;margin:16px 0 0;">If you didn't sign up for StockRush, you can ignore this email.</p>
    </td></tr>
  </table>
</body>
</html>`;

  const text = `Welcome to StockRush, ${rawName}.

Confirm your email address so we can keep your account secure:

${url}

If you didn't sign up for StockRush, you can ignore this email.`;

  return { subject, html, text };
};

module.exports = verificationEmail;
