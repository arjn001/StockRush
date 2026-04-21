/**
 * Error Handler Middleware - Centralizes all error responses
 *
 * Flow:
 * 1. Receives errors passed via next(error) from any route
 * 2. Logs the error for debugging
 * 3. Returns a consistent JSON error response
 */

const logger = require('../config/logger');

const errorHandler = (err, req, res, next) => {
  logger.error({ error: err.message, stack: err.stack }, 'Unhandled error');

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation Error',
      message: err.message
    });
  }

  if (err.name === 'UnauthorizedError' || err.status === 401) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: err.message || 'Access denied'
    });
  
}
if (err.status === 404) {
    return res.status(404).json({
      error: 'Not Found',
      message: err.message || 'Resource not found'
    });
  }

  return res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: err.message || 'Something went wrong'
  });
};

module.exports = errorHandler;