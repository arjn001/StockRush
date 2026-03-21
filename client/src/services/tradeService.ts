/**
 * Trade Service
 *
 * Client-side service for executing buy and sell trades via the StockRush
 * backend API. Requires a valid JWT token in localStorage.
 *
 * Endpoints:
 *   POST /api/v1/trades/buy   — Buy an asset
 *   POST /api/v1/trades/sell  — Sell an asset
 */

import type { Trade, TradeRequest, TradeResponse, TradeErrorResponse } from '../types/trade';

const BASE_URL = '/api/v1/trades';

/**
 * Reads the JWT token from localStorage.
 * Throws if no token is present (user not logged in).
 */
function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('You must be logged in to trade');
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

/**
 * Parses an API response, throwing the server error message on non-OK status.
 */
async function handleResponse(res: Response): Promise<TradeResponse> {
  const body = await res.json();

  if (!res.ok) {
    const message = (body as TradeErrorResponse).error || 'Trade failed';
    throw new Error(message);
  }

  return body as TradeResponse;
}

/**
 * POST /api/v1/trades/buy
 *
 * Buys an asset at the given market price.
 */
export async function buyAsset(data: TradeRequest): Promise<TradeResponse> {
  const res = await fetch(`${BASE_URL}/buy`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });

  return handleResponse(res);
}

/**
 * POST /api/v1/trades/sell
 *
 * Sells an asset at the given market price.
 */
export async function sellAsset(data: TradeRequest): Promise<TradeResponse> {
  const res = await fetch(`${BASE_URL}/sell`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });

  return handleResponse(res);
}

/**
 * GET /api/v1/trades/history
 *
 * Returns the authenticated user's complete trade history.
 */
export async function getTradeHistory(since?: string): Promise<Trade[]> {
  const url = since
    ? `${BASE_URL}/history?since=${encodeURIComponent(since)}`
    : `${BASE_URL}/history`;
  const res = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!res.ok) {
    const body = await res.json();
    throw new Error(body.error || 'Failed to fetch trade history');
  }

  const body = await res.json();
  return body.trades;
}
