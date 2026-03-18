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
        setSummary(data);
      } catch (err) {
        console.error("Portfolio Fetch Error:", err);
        setError("Could not load portfolio data. Please check your connection.");
      } finally {
        setLoading(false);
      }
    }

    fetchPortfolio();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header Section */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold text-white tracking-tight">Portfolio</h1>
        <p className="text-slate-400 text-sm">Real-time overview of your capital and investments.</p>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Summary Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          // Loading Skeletons
          [...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-900/50 border border-slate-800 rounded-xl animate-pulse" />
          ))
        ) : summary ? (
          <>
            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-widest font-semibold mb-2">Available Cash</p>
              <p className="text-3xl font-bold text-green-400">
                ${summary.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>

            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-widest font-semibold mb-2">Total Invested</p>
              <p className="text-3xl font-bold text-white">
                ${summary.total_invested.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>

            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-widest font-semibold mb-2">Active Assets</p>
              <p className="text-3xl font-bold text-blue-400">
                {summary.holdings_count}
              </p>
            </div>
          </>
        ) : null}
      </div>

      {/* Placeholder for STOCK-86 (Holdings Table) */}
      <div className="bg-slate-900/40 rounded-2xl border border-dashed border-slate-800 p-20 flex flex-col items-center justify-center text-center">
        <div className="bg-slate-800 p-3 rounded-full mb-4">
          <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
        </div>
        <h3 className="text-white font-medium">No Holdings to Display</h3>
        <p className="text-slate-500 text-sm mt-1 max-w-xs">
          Once you complete STOCK-86, your asset table will appear here.
        </p>
      </div>
    </div>
  );
}

export default PortfolioPage;