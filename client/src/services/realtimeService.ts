import { io, Socket } from 'socket.io-client';

interface SubscriptionMap {
  [key: string]: number; // key: "stocks:AAPL", value: latest sequence number
}

interface PriceUpdate {
  symbol: string;
  price: number;
  timestamp: number;
  sequence: number;
}

interface AlertTriggered {
  symbol: string;
  alertId: string;
  currentPrice: number;
  threshold: number;
  type: 'above' | 'below';
  triggeredAt: string;
}

class RealtimeService {
  private static instance: RealtimeService;
  private socket: Socket | null = null;
  private subscriptions: SubscriptionMap = {};
  private isConnecting = false;

  private constructor() {}

  static getInstance(): RealtimeService {
    if (!RealtimeService.instance) {
      RealtimeService.instance = new RealtimeService();
    }
    return RealtimeService.instance;
  }

  /**
   * Connect to Socket.IO server with JWT authentication
   */
  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve();
        return;
      }

      if (this.isConnecting) {
        // Already connecting, wait for it
        this.socket?.once('connect', () => resolve());
        this.socket?.once('connect_error', reject);
        return;
      }

      this.isConnecting = true;

      this.socket = io('/', {
        path: '/api/socket.io',
        auth: { token },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
      });

      this.socket.on('connect', () => {
        console.log('Socket.IO connected');
        this.isConnecting = false;
        this.resubscribeAll();
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('Socket.IO connection error:', error);
        this.isConnecting = false;
        reject(error);
      });

      this.socket.on('disconnect', () => {
        console.log('Socket.IO disconnected');
      });
    });
  }

  /**
   * Subscribe to live price updates for an asset
   * marketType: "stocks" or "crypto"
   * symbol: "AAPL", "BTC", etc.
   * callback: function to call when price updates arrive
   */
  subscribeLivePrice(
    marketType: string,
    symbol: string,
    callback: (update: PriceUpdate) => void
  ): () => void {
    if (!this.socket) {
      console.warn('Socket.IO not connected');
      return () => {};
    }

    const key = `${marketType}:${symbol}`;
    this.subscriptions[key] = 0; // Start with sequence 0

    // Listen for price:update events filtered to this symbol
    const handler = (update: PriceUpdate) => {
      // Drop out-of-order updates
      if (update.sequence <= this.subscriptions[key]) {
        return;
      }

      this.subscriptions[key] = update.sequence;
      callback(update);
    };

    this.socket.on(`price:update:${key}`, handler);

    // Tell server we're subscribing
    this.socket.emit('subscribe:price', { marketType, symbol });

    // Return unsubscribe function
    return () => {
      this.socket?.off(`price:update:${key}`, handler);
      this.socket?.emit('unsubscribe:price', { marketType, symbol });
      delete this.subscriptions[key];
    };
  }

  /**
   * Subscribe to alert triggers
   * callback: function to call when an alert is triggered
   */
  subscribeAlerts(callback: (alert: AlertTriggered) => void): () => void {
    if (!this.socket) {
      console.warn('Socket.IO not connected');
      return () => {};
    }

    const handler = (alert: AlertTriggered) => {
      callback(alert);
    };

    this.socket.on('alert:triggered', handler);

    // Tell server we're listening for alerts
    this.socket.emit('subscribe:alerts');

    // Return unsubscribe function
    return () => {
      this.socket?.off('alert:triggered', handler);
      this.socket?.emit('unsubscribe:alerts');
    };
  }

  /**
   * Re-subscribe to all active subscriptions (called on reconnect)
   */
  private resubscribeAll(): void {
    Object.keys(this.subscriptions).forEach((key) => {
      const [marketType, symbol] = key.split(':');
      this.socket?.emit('subscribe:price', { marketType, symbol });
    });

    if (Object.keys(this.subscriptions).length > 0) {
      this.socket?.emit('subscribe:alerts');
    }
  }

  /**
   * Disconnect from Socket.IO server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.subscriptions = {};
    }
  }

  /**
   * Check if socket is connected
   */
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const realtimeService = RealtimeService.getInstance();
export type { PriceUpdate, AlertTriggered };
