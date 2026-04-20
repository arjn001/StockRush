/**
 * DIP seam over Socket.IO's emit API.
 *
 * SRP: owns (a) the room-naming convention `quote:${marketType}:${symbol}`
 * and (b) every call site that translates a (marketType, symbol) tuple
 * into a Socket.IO emit. No other module should call `io.to(...)` directly.
 */

const { EVENTS } = require('./events');

function createBroadcastChannel({ io }) {
  // Room names are owned here and nowhere else. socketServer uses
  // `channel.roomName(...)` for `socket.join()` so the convention is
  // impossible to drift between publisher and subscriber.
  const roomOf = (marketType, symbol) => `quote:${marketType}:${symbol}`;

  function roomName(marketType, symbol) {
    return roomOf(marketType, symbol);
  }

  // Room fan-out: every socket subscribed to (marketType, symbol) receives it.
  function broadcast(marketType, symbol, payload) {
    io.to(roomOf(marketType, symbol)).emit(EVENTS.PRICE_UPDATE, payload);
  }

  // Room fan-out used for upstream failures that affect every subscriber of
  // a given symbol (e.g. UPSTREAM_FAILED, RATE_LIMITED_UPSTREAM).
  function broadcastError(marketType, symbol, errorPayload) {
    io.to(roomOf(marketType, symbol)).emit(EVENTS.PRICE_ERROR, errorPayload);
  }

  // Direct send: the newly-subscribed socket is the only one that needs the
  // initial snapshot. marketType/symbol are currently unused for routing but
  // preserved in the signature so future observability or pre-send validation
  // (e.g. "socket must already be in the corresponding room") can be added
  // without breaking callers.
  function sendSnapshot(socket, marketType, symbol, payload) {
    void marketType;
    void symbol;
    socket.emit(EVENTS.PRICE_SNAPSHOT, payload);
  }

  // Direct send used for subscribe-time errors that affect one socket only
  // (e.g. SUBSCRIPTION_LIMIT, RATE_LIMITED, INVALID_SYMBOL).
  function sendError(socket, errorPayload) {
    socket.emit(EVENTS.PRICE_ERROR, errorPayload);
  }

  // Directed send to all sockets belonging to a specific user.
  // Used for alert notifications that target a user, not a symbol room.
  function sendAlertToUser(userId, payload) {
    io.to(`user:${userId}`).emit(EVENTS.ALERT_TRIGGERED, payload);
  }

  return {
    roomName,
    broadcast,
    broadcastError,
    sendSnapshot,
    sendError,
    sendAlertToUser,
  };
}

module.exports = { createBroadcastChannel };
