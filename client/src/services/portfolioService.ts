import { getAuthHeaders } from './authService';
import type { PricePoint } from './marketService';

const BASE_URL = '/api/v1/portfolio';

export interface PortfolioSummary {
  balance: number;
  total_invested: number; 
  holdings_count: number;  
  todayPnL?: number;
  todayPnLPercent?: number;
}

export interface Holding {
  symbol: string;
  market_type: string;
  quantity: number;
  avg_buy_price: string | number; // Backend usually returns decimals as strings
}

// Fetch Summary
export async function getPortfolioSummary(): Promise<PortfolioSummary> {
  const res = await fetch(`${BASE_URL}/summary`, {
    headers: getAuthHeaders({
      'Content-Type': 'application/json'
    }),
  });
  if (!res.ok) throw new Error('Failed to fetch portfolio summary');
  return res.json();
}

// Fetch Holdings
export async function getPortfolioHoldings(): Promise<Holding[]> {
  const res = await fetch(`${BASE_URL}`, {
    headers: getAuthHeaders({
      'Content-Type': 'application/json'
    }),
  });
  if (!res.ok) throw new Error('Failed to fetch holdings');
  const data = await res.json();
  return data.holdings;


}

export async function getPortfolioSnapshots(): Promise<PricePoint[]> {
  const res = await fetch(`${BASE_URL}/snapshots`, {
    headers: getAuthHeaders({
      'Content-Type': 'application/json'
    }),
  });
  if (!res.ok) throw new Error('Failed to fetch portfolio snapshots');
  const data = await res.json();
  return data.snapshots;

}