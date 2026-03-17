import { useEffect, useState } from 'react';
import { getPortfolioSummary, type PortfolioSummary } from '../services/portfolioService';

function PortfolioPage() {
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPortfolio() {
      try {
        const data = await getPortfolioSummary();
        console.log("Portfolio Data from API:", data); // <-- Crucial for our test!
        setSummary(data);
      } catch (err) {
        console.error(err);
        setError("Could not load portfolio data. Check console for details.");
      } finally {
        setLoading(false);
      }
    }

    fetchPortfolio();
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-white mb-6">Portfolio</h1>
      
      {loading && <p className="text-slate-400 animate-pulse">Loading your assets...</p>}
      
      {error && (
        <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-400">
          {error}
        </div>
      )}
      
      {summary && (
        <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 inline-block">
          <p className="text-slate-400 text-xs uppercase tracking-widest mb-2">Total Value</p>
          <p className="text-4xl font-extrabold text-white">${summary.totalValue.toFixed(2)}</p>
        </div>
      )}
    </div>
  );
}

export default PortfolioPage;