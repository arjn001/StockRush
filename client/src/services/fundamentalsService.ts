/**
 * Fundamentals Service
 * Fetches fundamental stock data (PE ratio, EPS, market cap, etc.)
 */

export interface Fundamentals {
  symbol: string;
  marketCap: string | null;
  peRatio: number | null;
  forwardPE: number | null;
  eps: number | null;
  priceToBook: number | null;
  bookValue: number | null;
  dividendRate: number | null;
  dividendYield: number | null;
  fiftyTwoWeekRange: {
    low: number | null;
    high: number | null;
  };
  fiftyTwoWeekChangePercent: number | null;
  earningsDate: string | null;
  sharesOutstanding: string | null;
  averageDailyVolume3Month: string | null;
  averageAnalystRating: number | null;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

export async function getFundamentals(symbol: string, assetType: 'stock' | 'crypto' = 'stock'): Promise<Fundamentals | null> {
  try {
    const endpoint = assetType === 'crypto'
      ? `/api/v1/markets/${symbol}/crypto-fundamentals`
      : `/api/v1/markets/${symbol}/fundamentals`;

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      console.error(`Failed to fetch fundamentals for ${symbol}:`, response.statusText);
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching fundamentals for ${symbol}:`, error);
    return null;
  }
}
