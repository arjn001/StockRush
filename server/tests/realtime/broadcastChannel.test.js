const { createBroadcastChannel } = require('../../src/realtime/broadcastChannel');
const { EVENTS } = require('../../src/realtime/events');

describe('broadcastChannel', () => {
  let emitToRoomSpy;
  let toSpy;
  let io;
  let socket;
  let channel;

  beforeEach(() => {
    emitToRoomSpy = jest.fn();
    toSpy = jest.fn(() => ({ emit: emitToRoomSpy }));
    io = { to: toSpy };

    socket = { emit: jest.fn() };

    channel = createBroadcastChannel({ io });
  });

  describe('roomName', () => {
    test('formats as `quote:${marketType}:${symbol}`', () => {
      expect(channel.roomName('stock', 'AAPL')).toBe('quote:stock:AAPL');
      expect(channel.roomName('crypto', 'bitcoin')).toBe('quote:crypto:bitcoin');
    });
  });

  describe('broadcast', () => {
    test('emits PRICE_UPDATE to the correct room with the given payload', () => {
      const payload = {
        marketType: 'stock',
        symbol: 'AAPL',
        price: 150,
        change_24h: 1.2,
        volume_24h: 1_000_000,
      };

      channel.broadcast('stock', 'AAPL', payload);

      expect(toSpy).toHaveBeenCalledTimes(1);
      expect(toSpy).toHaveBeenCalledWith('quote:stock:AAPL');
      expect(emitToRoomSpy).toHaveBeenCalledTimes(1);
      expect(emitToRoomSpy).toHaveBeenCalledWith(EVENTS.PRICE_UPDATE, payload);
    });

    test('uses the same room name as roomName() — convention is single-sourced', () => {
      channel.broadcast('crypto', 'bitcoin', { price: 100000 });
      expect(toSpy).toHaveBeenCalledWith(channel.roomName('crypto', 'bitcoin'));
    });

    test('does not emit directly on any socket', () => {
      channel.broadcast('stock', 'AAPL', { price: 150 });
      expect(socket.emit).not.toHaveBeenCalled();
    });
  });

  describe('broadcastError', () => {
    test('emits PRICE_ERROR to the correct room with the error payload', () => {
      const err = {
        marketType: 'stock',
        symbol: 'AAPL',
        code: 'UPSTREAM_FAILED',
        message: 'yahoo returned 500',
      };

      channel.broadcastError('stock', 'AAPL', err);

      expect(toSpy).toHaveBeenCalledWith('quote:stock:AAPL');
      expect(emitToRoomSpy).toHaveBeenCalledWith(EVENTS.PRICE_ERROR, err);
    });
  });

  describe('sendSnapshot', () => {
    test('emits PRICE_SNAPSHOT directly on the given socket, not via io.to()', () => {
      const payload = {
        marketType: 'stock',
        symbol: 'AAPL',
        price: 150,
      };

      channel.sendSnapshot(socket, 'stock', 'AAPL', payload);

      expect(socket.emit).toHaveBeenCalledTimes(1);
      expect(socket.emit).toHaveBeenCalledWith(EVENTS.PRICE_SNAPSHOT, payload);
      expect(toSpy).not.toHaveBeenCalled();
    });
  });

  describe('sendError', () => {
    test('emits PRICE_ERROR directly on the given socket, not via io.to()', () => {
      const err = {
        marketType: 'stock',
        symbol: 'AAPL',
        code: 'SUBSCRIPTION_LIMIT',
        message: 'per-socket cap exceeded',
      };

      channel.sendError(socket, err);

      expect(socket.emit).toHaveBeenCalledTimes(1);
      expect(socket.emit).toHaveBeenCalledWith(EVENTS.PRICE_ERROR, err);
      expect(toSpy).not.toHaveBeenCalled();
    });
  });
});
