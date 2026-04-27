/**
 * HTTP error type + canonical error codes for the API envelope.
 * Controllers call next(new HttpError(...)); errorHandler renders
 * the response. The `code` field is machine-readable and stable
 * across versions; the `message` is human-facing.
 */

class HttpError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

const ErrorCodes = Object.freeze({
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  GONE: 'GONE',
  EMAIL_MISMATCH: 'EMAIL_MISMATCH',
  INSUFFICIENT_BALANCE: 'INSUFFICIENT_BALANCE',
  INSUFFICIENT_HOLDINGS: 'INSUFFICIENT_HOLDINGS',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  MAILER_FAILED: 'MAILER_FAILED',
});

module.exports = { HttpError, ErrorCodes };
