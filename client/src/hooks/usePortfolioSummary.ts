import { useState, useEffect } from 'react';
import { getPortfolioSummary, getPortfolioHoldings, getStockPrice, getCryptoPrice } from '../services/marketService';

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

        // Calculate total current value of holdings by fetching live prices
        let holdingsCurrentValue = 0;
        
        for (const holding of holdings) {
          try {
            const quote = holding.market_type === 'crypto'
              ? await getCryptoPrice(holding.symbol.toLowerCase())
              : await getStockPrice(holding.symbol);
            
            const currentPrice = quote.price;
            holdingsCurrentValue += holding.quantity * currentPrice;
          } catch (err) {
            console.error(`Failed to fetch price for ${holding.symbol}:`, err);
            // Fall back to avg_buy_price if live price fails
            holdingsCurrentValue += holding.quantity * holding.avg_buy_price;
          }
        }

        // Total current portfolio value = cash + current value of holdings
        const totalCurrentValue = summary.balance + holdingsCurrentValue;

        // P&L = current value - starting balance ($10,000)
        const totalPnL = totalCurrentValue - 10000;
        const totalPnLPercent = parseFloat(((totalPnL / 10000) * 100).toFixed(2));

        setData({
          totalValue: parseFloat(totalCurrentValue.toFixed(2)),
          balance: summary.balance,
          totalInvested: summary.total_invested,
          totalPnL: parseFloat(totalPnL.toFixed(2)),
          totalPnLPercent: totalPnLPercent,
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