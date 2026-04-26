/**
 * Zod schemas for the group endpoints. The validate() middleware
 * uses these to reject malformed group create / invite / accept /
 * leaderboard-scope requests before the controller invokes
 * groupService.
 */

const { z } = require('zod');

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const createGroupBody = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'name must be at least 2 characters')
    .max(100, 'name must be at most 100 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'description must be at most 500 characters')
    .optional(),
  startingBalance: z
    .number()
    .positive('startingBalance must be greater than 0')
    .max(1_000_000, 'startingBalance must be at most 1,000,000')
    .optional(),
});

const inviteBody = z.object({
  email: z
    .string()
    .regex(emailRegex, 'Please provide a valid email address')
    .transform((value) => value.toLowerCase()),
});

const groupIdParam = z.object({
  id: z.string().uuid('id must be a valid UUID'),
});

const acceptParams = z.object({
  token: z
    .string()
    .regex(/^[a-f0-9]{64}$/, 'invitation token is malformed'),
});

const leaderboardQuery = z.object({
  group: z.string().uuid('group must be a valid UUID').optional(),
  filter: z.enum(['daily', 'weekly', 'all-time']).optional(),
});

module.exports = {
  createGroupBody,
  inviteBody,
  groupIdParam,
  acceptParams,
  leaderboardQuery,
};
