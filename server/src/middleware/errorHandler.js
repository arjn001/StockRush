/**
 * Error Handler Middleware - Centralizes all error responses
 * 
 * Flow:
 * 1. Receives errors passed via next(error) from any route
 * 2. Logs the error for debugging
 * 3. Returns a consistent JSON error response
 */

const errorHandler = (err, req, res, next) => {
  console.error(`[Error] ${err.message}`);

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
