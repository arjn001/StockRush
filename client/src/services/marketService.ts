/**
 * Market Data Service
 *
 * Client-side service that fetches stock and crypto market data from the
 * StockRush backend API. The backend proxies requests to:
 *   - Alpha Vantage (stocks) — cached for 5 minutes
 *   - CoinGecko (crypto)    — cached for 60 seconds
 *
 * In development, Vite proxies /api requests to http://localhost:5000
 * (see vite.config.ts → server.proxy).
 *
 * Backend flow:
 *   marketService.ts → routes/markets.js → marketController.js →
 *     marketService.js → cache.js (Redis) → alphaVantageAdapter.js
 *
 * See: docs/api-contracts/market-endpoints.md for the full API contract
 * See: docs/architecture/market-data-design.md for caching strategy
 */

// ── Response Types ──────────────────────────────────────────────────
// These mirror the JSON shapes defined in docs/api-contracts/market-endpoints.md

/** A single timestamp + price pair returned by the /history endpoint */
export interface PricePoint {
  timestamp: string; // ISO 8601, e.g. "2026-02-20T00:00:00.000Z"
  price: number;
}

/** Current quote for a stock or crypto asset (from /:symbol/price) */
export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change_24h: number;
  volume_24h: number;
  market_type: string;
  last_updated: string;
}

/** Full response from the /:symbol/history endpoint */
export interface HistoryResponse {
  symbol: string;
  range: string;
  market_type: string;
  prices: PricePoint[];
}

// ── API Base URL ────────────────────────────────────────────────────
const BASE_URL = '/api/v1/markets';

// ── API Functions ───────────────────────────────────────────────────

/**
 * Fetches the current price for a stock symbol.
 *
 * GET /api/v1/markets/:symbol/price?type=stock
 *
 * Example: getStockPrice('SPY') → { symbol: 'SPY', price: 503.42, ... }
 */
export async function getStockPrice(symbol: string): Promise<StockQuote> {
  const res = await fetch(`${BASE_URL}/${symbol}/price?type=stock`);

  if (!res.ok) {
    throw new Error(`Failed to fetch price for ${symbol}`);
  }

  return res.json();
}

/**
 * Fetches historical daily prices for a stock symbol.
 * Returns ~100 trading days of data (Alpha Vantage "compact" output).
 *
 * GET /api/v1/markets/:symbol/history?type=stock
 *
 * Example: getStockHistory('SPY') → { prices: [{ timestamp, price }, ...] }
 */
export async function getStockHistory(symbol: string): Promise<HistoryResponse> {
  const res = await fetch(`${BASE_URL}/${symbol}/history?type=stock`);

  if (!res.ok) {
    throw new Error(`Failed to fetch history for ${symbol}`);
  }

  return res.json();
}
