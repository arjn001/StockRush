const BASE_URL = '/api/v1/portfolio';

export interface PortfolioSummary {
  balance: number;
  total_invested: number; 
  holdings_count: number;  
  // Note:Backend person hasn't implemented todayPnL yet, so we'll keep these optional
  todayPnL?: number;
  todayPnLPercent?: number;
}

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