const jwt = require('jsonwebtoken');

/**
 * Auth Middleware - Protects routes by verifying JWT tokens
 * 
 * Flow:
 * 1. Extract token from Authorization header (Bearer <token>)
 * 2. If no token → return 401
 * 3. Verify token using JWT_SECRET
 * 4. If invalid/expired → return 401
 * 5. Attach user data to req.user and continue to route
 */
const authMiddleware = (req, res, next) => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1]; // Get the token part after "Bearer "

    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user info to request object so routes can access it
    req.user = decoded; // { id, email, iat, exp }

    // Continue to the actual route handler
    next();

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = authMiddleware;