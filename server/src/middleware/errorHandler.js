/**
 * Central error middleware. Renders the API error envelope
 * for HttpError instances and a sanitized 500 for anything else.
 * The `next` parameter is required by Express to recognize the
 * 4-arity signature as an error handler.
 */

const logger = require('../config/logger');
const { HttpError, ErrorCodes } = require('../utils/errors');

const errorHandler = (err, req, res, next) => {
  if (err instanceof HttpError) {
    if (err.statusCode >= 500) {
      logger.error(
        { error: err.message, code: err.code, stack: err.stack },
        'Server error'
      );
    } else {
      logger.warn({ error: err.message, code: err.code }, 'Client error');
    }
    const body = { error: err.message, code: err.code };
    if (err.details !== undefined) body.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  logger.error({ error: err.message, stack: err.stack }, 'Unhandled error');
  return res.status(500).json({
    error: 'Internal server error',
    code: ErrorCodes.INTERNAL_ERROR,
  });
};

module.exports = errorHandler;
