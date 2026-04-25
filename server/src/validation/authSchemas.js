/**
 * Zod schemas for the auth endpoints. Mirrors the regex rules
 * previously enforced inline in authController so the validate()
 * middleware can reject malformed requests before they hit the
 * controller.
 */

const { z } = require('zod');

const usernameRegex = /^[a-zA-Z0-9_]{3,50}$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

const registerBody = z.object({
  username: z
    .string()
    .regex(
      usernameRegex,
      'Username must be 3-50 characters, alphanumeric and underscores only'
    ),
  email: z
    .string()
    .email('Please provide a valid email address')
    .max(254, 'Email must be at most 254 characters'),
  password: z
    .string()
    .regex(
      passwordRegex,
      'Password must be at least 8 characters with uppercase, lowercase, and a number'
    ),
});

const loginBody = z.object({
  email: z
    .string()
    .email('Please provide a valid email address')
    .max(254, 'Email must be at most 254 characters'),
  password: z.string().min(1, 'Password is required'),
});

module.exports = { registerBody, loginBody };
