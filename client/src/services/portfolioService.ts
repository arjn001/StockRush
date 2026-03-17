const BASE_URL = '/api/v1/portfolio'; // We will test if this is the right backend route!

export interface PortfolioSummary {
  balance: number;
  totalValue: number;
  holdingsCount: number;
  todayPnL: number;
  todayPnLPercent: number;
}

/**
 * Fetches the user's high-level portfolio stats
 */
export async function getPortfolioSummary(): Promise<PortfolioSummary> {
  const token = localStorage.getItem('token'); 
  
  const res = await fetch(`${BASE_URL}/summary`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  if (!res.ok) {
    throw new Error('Failed to fetch portfolio summary');
  }

  return res.json();
}