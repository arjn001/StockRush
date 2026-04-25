// Trade API types — request/response shapes for POST /api/v1/trades/buy|sell

export type TradeSide = 'buy' | 'sell';

export interface TradeRequest {
  symbol: string;
  market_type: 'stock' | 'crypto';
  quantity: number;
  price: number;
}

export interface Trade {
  id: string;
  user_id: string;
  symbol: string;
  market_type: string;
  side: TradeSide;
  quantity: number;
  price: number;
  total: number;
  executed_at: string;
}

export interface TradeResponse {
  message: string;
  trade: Trade;
  balance: number;
  xp?: number | null;
  level?: number | null;
}

export interface TradeErrorResponse {
  error: string;
}
