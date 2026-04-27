/**
 * Group service. Read + write surface for groups and membership.
 * The invitation flow (token, mailer) lives in this module and lands
 * in a follow-up commit. Membership is the authorization boundary:
 * getGroup returns 403 to non-members; leaveGroup returns 400 to
 * owners (must transfer or delete first).
 *
 * Author: Nikola Markovic
 */

const crypto = require('crypto');

const db = require('../config/db');
const logger = require('../config/logger');
const mailerService = require('./mailer');
const groupInviteEmail = require('./mailer/templates/groupInviteEmail');
const { HttpError, ErrorCodes } = require('../utils/errors');

const APP_URL = process.env.APP_URL || 'http://localhost:5173';

const listMyGroups = async (userId) => {
  const { rows } = await db.query(
    `SELECT g.id,
            g.name,
            g.description,
            g.owner_id,
            g.starting_balance,
            g.created_at,
            gm.role,
            gm.joined_at,
            (SELECT COUNT(*)::INT FROM group_members WHERE group_id = g.id) AS member_count
       FROM groups g
       JOIN group_members gm ON gm.group_id = g.id
      WHERE gm.user_id = $1
      ORDER BY gm.joined_at DESC`,
    [userId]
  );
  return rows;
};

const getGroup = async (groupId, userId) => {
  const groupRes = await db.query(
    `SELECT g.id,
            g.name,
            g.description,
            g.owner_id,
            g.starting_balance,
            g.created_at,
            EXISTS(
              SELECT 1 FROM group_members
              WHERE group_id = g.id AND user_id = $2
            ) AS is_member
       FROM groups g
      WHERE g.id = $1`,
    [groupId, userId]
  );

  if (groupRes.rows.length === 0) {
    throw new HttpError(404, ErrorCodes.NOT_FOUND, 'Group not found');
  }

  const { is_member: isMember, ...group } = groupRes.rows[0];
  if (!isMember) {
    throw new HttpError(403, ErrorCodes.FORBIDDEN, 'Not a member of this group');
  }

  const membersRes = await db.query(
    `SELECT gm.user_id,
            gm.role,
            gm.joined_at,
            u.username,
            u.display_name
       FROM group_members gm
       JOIN users u ON u.id = gm.user_id
      WHERE gm.group_id = $1
      ORDER BY gm.joined_at`,
    [groupId]
  );

  return { ...group, members: membersRes.rows };
};

// % return is computed against the group's own starting_balance, so the same
// user appears with different return_pct in groups configured with different
// denominators. Members without a snapshot yet are ranked at 0% (total_value
// defaults to starting_balance via COALESCE).
const getGroupLeaderboard = async (groupId) => {
  const { rows } = await db.query(
    `WITH latest AS (
       SELECT DISTINCT ON (user_id) user_id, total_value, snapshot_date
         FROM portfolio_snapshots
         ORDER BY user_id, snapshot_date DESC
     ),
     g AS (
       SELECT id, starting_balance FROM groups WHERE id = $1
     )
     SELECT
       gm.user_id,
       u.username,
       u.display_name,
       COALESCE(latest.total_value, g.starting_balance) AS total_value,
       g.starting_balance,
       ROUND(
         (COALESCE(latest.total_value, g.starting_balance) - g.starting_balance)
         / g.starting_balance * 100,
         2
       ) AS return_pct,
       RANK() OVER (
         ORDER BY COALESCE(latest.total_value, g.starting_balance) DESC
       )::INT AS rank
     FROM group_members gm
     CROSS JOIN g
     JOIN users u ON u.id = gm.user_id
     LEFT JOIN latest ON latest.user_id = gm.user_id
     WHERE gm.group_id = $1
     ORDER BY rank, u.username`,
    [groupId]
  );
  return rows;
};

const createGroup = async (ownerId, { name, description, startingBalance }) => {
  const cols = ['name', 'description', 'owner_id'];
  const vals = [name, description ?? null, ownerId];
  if (startingBalance != null) {
    cols.push('starting_balance');
    vals.push(startingBalance);
  }
  const placeholders = vals.map((_, i) => `$${i + 1}`).join(', ');

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const groupRes = await client.query(
      `INSERT INTO groups (${cols.join(', ')})
       VALUES (${placeholders})
       RETURNING id, name, description, owner_id, starting_balance, created_at`,
      vals
    );
    const group = groupRes.rows[0];
    await client.query(
      `INSERT INTO group_members (group_id, user_id, role)
       VALUES ($1, $2, 'owner')`,
      [group.id, ownerId]
    );
    await client.query('COMMIT');
    return group;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const leaveGroup = async (groupId, userId) => {
  const { rows } = await db.query(
    `SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`,
    [groupId, userId]
  );
  if (rows.length === 0) {
    throw new HttpError(404, ErrorCodes.NOT_FOUND, 'Not a member of this group');
  }
  if (rows[0].role === 'owner') {
    throw new HttpError(400, ErrorCodes.FORBIDDEN, 'Owner cannot leave group');
  }
  await db.query(
    `DELETE FROM group_members WHERE group_id = $1 AND user_id = $2`,
    [groupId, userId]
  );
};

const inviteToGroup = async (groupId, inviterUserId, email) => {
  // getGroup enforces the membership boundary (404 / 403) and returns the
  // group payload the email template needs.
  const group = await getGroup(groupId, inviterUserId);

  const inviterRes = await db.query(
    `SELECT id, username, display_name, email FROM users WHERE id = $1`,
    [inviterUserId]
  );
  const inviter = inviterRes.rows[0];

  // Block self-invites at the source so the inviter never receives an email
  // pointing at their own account, which they could then consume by accident
  // and burn the invitation slot.
  if (inviter.email && inviter.email.toLowerCase() === email.toLowerCase()) {
    throw new HttpError(
      400,
      ErrorCodes.VALIDATION_FAILED,
      'You cannot invite your own email address'
    );
  }

  const token = crypto.randomBytes(32).toString('hex');
  const inviteRes = await db.query(
    `INSERT INTO group_invitations (group_id, invited_by, email, token)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [groupId, inviterUserId, email, token]
  );
  const invitationId = inviteRes.rows[0].id;
  const acceptUrl = `${APP_URL}/groups/invite/${token}`;

  // Mailer failures must never break the invite — copy-link is the canonical
  // delivery path and the API always returns acceptUrl. Real delivery is a
  // best-effort overlay on top.
  let mailed = false;
  try {
    await mailerService.send({
      to: email,
      ...groupInviteEmail(inviter, group, acceptUrl),
    });
    mailed = true;
  } catch (err) {
    logger.warn(
      { err: err.message, invitationId, groupId },
      'group invite mailer failed; copy-link fallback active'
    );
  }

  return { invitationId, acceptUrl, mailed };
};

const acceptInvitation = async (token, userId, userEmail) => {
  const inviteRes = await db.query(
    `SELECT id, group_id, email, accepted_at, expires_at
       FROM group_invitations
      WHERE token = $1`,
    [token]
  );
  if (inviteRes.rows.length === 0) {
    throw new HttpError(404, ErrorCodes.NOT_FOUND, 'Invitation not found');
  }
  const invite = inviteRes.rows[0];
  if (invite.accepted_at != null) {
    throw new HttpError(410, ErrorCodes.GONE, 'Invitation has already been accepted');
  }
  if (new Date(invite.expires_at).getTime() < Date.now()) {
    throw new HttpError(410, ErrorCodes.GONE, 'Invitation has expired');
  }

  // Email-targeted invites are bound to the recipient. Reject before any
  // state mutation so the wrong account can't burn someone else's invite.
  // Comparison is case-insensitive because invite emails are persisted
  // lowercased; the user's email is whatever they registered with.
  if (
    !userEmail ||
    invite.email.toLowerCase() !== userEmail.toLowerCase()
  ) {
    throw new HttpError(
      403,
      ErrorCodes.EMAIL_MISMATCH,
      `This invitation was sent to ${invite.email}. Log in with that account to accept it.`,
      { expectedEmail: invite.email }
    );
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO group_members (group_id, user_id, role)
       VALUES ($1, $2, 'member')
       ON CONFLICT (group_id, user_id) DO NOTHING`,
      [invite.group_id, userId]
    );
    await client.query(
      `UPDATE group_invitations SET accepted_at = NOW() WHERE id = $1`,
      [invite.id]
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return { groupId: invite.group_id };
};

module.exports = {
  listMyGroups,
  getGroup,
  getGroupLeaderboard,
  createGroup,
  leaveGroup,
  inviteToGroup,
  acceptInvitation,
};
