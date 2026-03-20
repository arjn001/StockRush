import { useState, useEffect } from 'react';
import { getPortfolioSummary, getPortfolioHoldings } from '../services/marketService';

interface PortfolioData {
  totalValue: number;
  balance: number;
  totalInvested: number;
  totalPnL: number;
  totalPnLPercent: number;
  holdingsCount: number;
}

export const usePortfolioSummary = () => {
  const [data, setData] = useState<PortfolioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch summary and holdings in parallel
        const [summary, holdings] = await Promise.all([
          getPortfolioSummary(),
          getPortfolioHoldings(),
        ]);

        // Calculate total current value of all holdings
        // For now, we'll use total_invested as proxy since we don't have live prices here
        // In reality, you'd fetch live prices for each holding
        const totalCurrentValue = summary.balance + summary.total_invested;

        const totalPnL = totalCurrentValue - (10000 - summary.balance);
        const totalPnLPercent = ((totalPnL / 10000) * 100).toFixed(2);

        setData({
          totalValue: parseFloat(totalCurrentValue.toFixed(2)),
          balance: summary.balance,
          totalInvested: summary.total_invested,
          totalPnL: parseFloat(totalPnL.toFixed(2)),
          totalPnLPercent: parseFloat(totalPnLPercent as string),
          holdingsCount: holdings.length,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch portfolio');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return { data, loading, error };
};