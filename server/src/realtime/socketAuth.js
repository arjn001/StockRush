/**
 * Anonymous-allowed JWT verification as a Socket.IO middleware.
 *
 * SRP: decodes the handshake token when present and valid; always calls next().
 * Auth failures attach `socket.data.user = null` — sockets are never rejected
 * here because price data is public.
 */

const jwt = require('jsonwebtoken');

function createSocketAuthMiddleware({ jwtSecret }) {
  return function socketAuthMiddleware(socket, next) {
    // Socket.IO long-polling cannot reliably set custom headers, so the token
    // must come from `socket.handshake.auth`, never from headers.
    const token =
      socket.handshake && socket.handshake.auth && socket.handshake.auth.token;

    if (!token || !jwtSecret) {
      socket.data.user = null;
      return next();
    }

    try {
      socket.data.user = jwt.verify(token, jwtSecret);
    } catch (err) {
      // Any verification failure (bad signature, expired, malformed) → anonymous.
      // We intentionally do not pass the error to `next()`; that would reject
      // the connection, which is not the policy for this app.
      void err;
      socket.data.user = null;
    }

    return next();
  };
}

module.exports = { createSocketAuthMiddleware };
