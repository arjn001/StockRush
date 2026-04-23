/**
 * Auth Middleware — verifies JWT and attaches req.user.
 * Missing or invalid tokens forward as UNAUTHORIZED HttpErrors so the
 * central errorHandler renders the API error envelope.
 * Co-author: Nikola
 */

const jwt = require('jsonwebtoken');
const { HttpError, ErrorCodes } = require('../utils/errors');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new HttpError(401, ErrorCodes.UNAUTHORIZED, 'Access denied. No token provided.')
    );
  }

  const token = authHeader.split(' ')[1];

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    return next(
      new HttpError(401, ErrorCodes.UNAUTHORIZED, 'Invalid or expired token')
    );
  }
};

module.exports = authMiddleware;
