import type { WatchlistItem, WatchlistResponse, AddToWatchlistRequest } from '../types/watchlist';
import { getAuthHeaders } from './authService';

const BASE_URL = '/api/v1/watchlist';

/**
 * Parses an API response, throwing the server error message on non-OK status.
 */
async function handleResponse(res: Response): Promise<WatchlistResponse> {
  const body = await res.json();

  if (!res.ok) {
    const message = (body as { error: string }).error || 'Something went wrong';
    throw new Error(message);
  }

  return body as WatchlistResponse;
}

/**
 * GET /api/v1/watchlist
 * Fetch all watchlist items for the authenticated user
 */
export async function getWatchlist(): Promise<WatchlistItem[]> {
  const res = await fetch(`${BASE_URL}`, {
    method: 'GET',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
    }),
  });

  const response = await handleResponse(res);
  return response.watchlist;
}

/**
 * POST /api/v1/watchlist
 * Add an asset to the user's watchlist
 */
export async function addToWatchlist(data: AddToWatchlistRequest): Promise<WatchlistItem> {
  const res = await fetch(`${BASE_URL}`, {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify(data),
  });

  const response = await handleResponse(res);
  return response.watchlist[0];
}

/**
 * DELETE /api/v1/watchlist/:symbol
 * Remove an asset from the user's watchlist
 */
export async function removeFromWatchlist(symbol: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/${symbol}`, {
    method: 'DELETE',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
    }),
  });

  if (!res.ok) {
    const body = await res.json();
    const message = (body as { error: string }).error || 'Something went wrong';
    throw new Error(message);
  }
}

/**
 * PATCH /api/v1/watchlist/:symbol/alert
 * Set a price alert for a watchlist item
 */
export async function setAlertThreshold(symbol: string, threshold: number): Promise<WatchlistItem> {
  const res = await fetch(`${BASE_URL}/${symbol}/alert`, {
    method: 'PATCH',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify({ alert_price: threshold }),
  });

  const response = await handleResponse(res);
  return response.watchlist[0];
}
