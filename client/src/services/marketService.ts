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

import { getAuthHeaders } from './authService';

// ── Response Types ──────────────────────────────────────────────────

/** A single timestamp + price pair returned by the /history endpoint */
export interface PricePoint {
  timestamp: string; // ISO 8601, e.g. "2026-02-20T00:00:00.000Z"
  price: number;
}

/** Current quote for a stock or crypto asset (from /:symbol/price) */
export interface StockQuote {
  id?: string;       // ← CoinGecko coin ID e.g. 'bitcoin', 'ethereum'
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

/** Response shape from /markets/stocks and /markets/crypto */
export interface MarketListResponse {
  markets: StockQuote[];
  page?: number;
  limit?: number;
  total?: number;
}

// ── API Base URL ────────────────────────────────────────────────────
const BASE_URL = '/api/v1/markets';

// ── Stock API Functions ─────────────────────────────────────────────

/**
 * Fetches the list of popular stocks with current prices.
 *
 * GET /api/v1/markets/stocks?search=...
 *
 * Example: getStockMarkets('AAPL') → { markets: [{ symbol: 'AAPL', ... }] }
 */
export async function getStockMarkets(search?: string): Promise<MarketListResponse> {
  const params = search ? `?search=${encodeURIComponent(search)}` : '';
  const res = await fetch(`${BASE_URL}/stocks${params}`);

  if (!res.ok) {
    throw new Error('Failed to fetch stock markets');
  }

  return res.json();
}

/**
 * Fetches the current price for a stock symbol.
 *
 * GET /api/v1/markets/:symbol/price?type=stock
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
 *
 * GET /api/v1/markets/:symbol/history?type=stock
 */
export async function getStockHistory(symbol: string): Promise<HistoryResponse> {
  const res = await fetch(`${BASE_URL}/${symbol}/history?type=stock`);

  if (!res.ok) {
    throw new Error(`Failed to fetch history for ${symbol}`);
  }

  return res.json();
}

// ── Crypto API Functions ────────────────────────────────────────────

/**
 * Fetches a paginated list of cryptocurrencies with current prices.
 *
 * GET /api/v1/markets/crypto?page=1&limit=20&search=...
 */
export async function getCryptoMarkets(
  page = 1,
  limit = 20,
  search?: string
): Promise<MarketListResponse> {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });
  if (search) params.set('search', search);

  const res = await fetch(`${BASE_URL}/crypto?${params}`);

  if (!res.ok) {
    throw new Error('Failed to fetch crypto markets');
  }

  return res.json();
}

/**
 * Fetches the current price for a crypto symbol.
 *
 * GET /api/v1/markets/:symbol/price?type=crypto
 */
export async function getCryptoPrice(symbol: string): Promise<StockQuote> {
  const res = await fetch(`${BASE_URL}/${symbol}/price?type=crypto`);

  if (!res.ok) {
    throw new Error(`Failed to fetch price for ${symbol}`);
  }

  return res.json();
}

/**
 * Search for any stock or cryptocurrency dynamically
 * 
 * GET /api/v1/markets/search?query=apple&type=all
 * 
 * @param {string} query - Search term (e.g., "apple", "BTC", "ethereum")
 * @param {string} type - Filter by type: 'stock', 'crypto', or 'all'
 * @returns {Promise<StockQuote[]>} - Array of matching assets
 */
export async function searchAssets(
  query: string,
  type: string = 'all'
): Promise<StockQuote[]> {
  if (!query || query.trim().length === 0) {
    return [];
  }

  const params = new URLSearchParams({
    query: query.trim(),
    type: type,
  });

  const res = await fetch(`${BASE_URL}/search?${params}`);

  if (!res.ok) {
    throw new Error('Failed to search assets');
  }

  const data = await res.json();
  return data.results || [];
}


/**
 * Fetches historical prices for a crypto symbol.
 *
 * GET /api/v1/markets/:symbol/history?type=crypto&range=7d
 */
export async function getCryptoHistory(
  symbol: string,
  range = '7d'
): Promise<HistoryResponse> {
  const res = await fetch(`${BASE_URL}/${symbol}/history?type=crypto&range=${range}`);

  if (!res.ok) {
    throw new Error(`Failed to fetch history for ${symbol}`);
  }

  return res.json();
}

// ── Technical Indicators ────────────────────────────────────────────

export interface IndicatorResult {
  value: number;
  period: number;
  signal: 'bullish' | 'bearish' | 'overbought' | 'oversold' | 'neutral';
}

export interface MACDResult {
  macd: number;
  signal: number;
  histogram: number;
  trend: 'bullish' | 'bearish';
}

export interface BollingerBandsResult {
  upper: number;
  middle: number;
  lower: number;
  bandwidth: number;
  signal: 'neutral' | 'overbought' | 'oversold';
}

export interface TechnicalIndicators {
  symbol: string;
  currentPrice: number;
  sma20: IndicatorResult;
  rsi14: IndicatorResult;
  macd: MACDResult;
  bollingerBands: BollingerBandsResult;
  calculatedAt: string;
}

/**
 * Fetches technical indicators for a stock or crypto symbol.
 * GET /api/v1/markets/:symbol/indicators?type=stock|crypto
 */
export async function getIndicators(symbol: string, assetType: 'stock' | 'crypto' = 'stock'): Promise<TechnicalIndicators> {
  const res = await fetch(`${BASE_URL}/${symbol}/indicators?type=${assetType}`);

  if (!res.ok) {
    throw new Error(`Failed to fetch indicators for ${symbol}`);
  }

  return res.json();
}

// ── Trading Bot ─────────────────────────────────────────────────────

export interface TradeSuggestion {
  action: 'BUY' | 'SELL' | 'HOLD';
  symbol: string;
  confidence: 'high' | 'medium' | 'low';
  reasoning: string;
  suggestedQuantity: number;
}

export interface TradingBotResponse {
  success: boolean;
  suggestions: TradeSuggestion[];
  analysedSymbols: string[];
  message?: string;
}

/**
 * Calls the trading bot to get AI-generated trade suggestions.
 * POST /api/v1/trading-bot/suggest
 */
export async function getTradingBotSuggestions(): Promise<TradingBotResponse> {
  const res = await fetch('/api/v1/trading-bot/suggest', {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
  });

  if (!res.ok) {
    throw new Error('Failed to get trading bot suggestions');
  }

  return res.json();
}

// ── Portfolio API Functions ─────────────────────────────────────────

/**
 * Fetches the portfolio summary.
 *
 * GET /api/v1/portfolio/summary
 */
export const getPortfolioSummary = async () => {
  const response = await fetch('/api/v1/portfolio/summary', {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch portfolio summary');
  return response.json();
};

/**
 * Fetches the portfolio holdings.
 *
 * GET /api/v1/portfolio
 */
export const getPortfolioHoldings = async () => {
  const response = await fetch('/api/v1/portfolio', {
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw new Error('Failed to fetch holdings');
  const data = await response.json();
  return data.holdings || [];
};
