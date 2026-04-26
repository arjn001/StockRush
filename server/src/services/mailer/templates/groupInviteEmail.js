/**
 * Group invite email template
 * Builds the transactional email sent when a group owner invites someone
 * by email. Pure function: (inviter, group, acceptUrl) -> { subject, html, text }.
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

const groupInviteEmail = (inviter, group, acceptUrl) => {
  const rawInviterName = inviter?.display_name || inviter?.username || 'A StockRush user';
  const rawGroupName = group?.name || 'a group';
  const rawDescription = group?.description || '';

  const inviterName = escapeHtml(rawInviterName);
  const groupName = escapeHtml(rawGroupName);
  const description = escapeHtml(rawDescription);

  const url = String(acceptUrl ?? '');
  const safeUrl = escapeHtml(url);

  const subject = `${rawInviterName} invited you to ${rawGroupName} on StockRush`;

  const descriptionHtml = description
    ? `<p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#555;">${description}</p>`
    : '';

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:8px;padding:32px;">
        <tr><td>
          <h1 style="margin:0 0 16px;font-size:22px;color:#111;">You're invited to ${groupName}.</h1>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.5;color:#333;">
            <strong>${inviterName}</strong> invited you to compete on a private leaderboard inside StockRush.
          </p>
          ${descriptionHtml}
          <p style="margin:0 0 24px;">
            <a href="${safeUrl}" style="display:inline-block;background:#0a7;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-size:15px;font-weight:600;">Accept invitation</a>
          </p>
          <p style="margin:0 0 8px;font-size:13px;color:#666;">Or paste this link in your browser:</p>
          <p style="margin:0;font-size:13px;color:#444;word-break:break-all;">${safeUrl}</p>
        </td></tr>
      </table>
      <p style="font-size:12px;color:#999;margin:16px 0 0;">If you weren't expecting this invite, you can ignore this email.</p>
    </td></tr>
  </table>
</body>
</html>`;

  const textDescription = rawDescription ? `\n${rawDescription}\n` : '';

  const text = `You're invited to ${rawGroupName}.

${rawInviterName} invited you to compete on a private leaderboard inside StockRush.${textDescription}

Accept your invitation:

${url}

If you weren't expecting this invite, you can ignore this email.`;

  return { subject, html, text };
};

module.exports = groupInviteEmail;
