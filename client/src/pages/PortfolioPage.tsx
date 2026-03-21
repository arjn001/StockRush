import { useEffect, useState } from 'react';
import { getPortfolioSummary, getPortfolioHoldings, type PortfolioSummary, type Holding } from '../services/portfolioService';
import { getStockPrice, getCryptoPrice } from '../services/marketService';

// We create a new interface that combines the DB holding + the Live Price
interface LiveHolding extends Holding {
  currentPrice: number | null;
  pnlDollar: number | null;
  pnlPercent: number | null;
}

function PortfolioPage() {
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [holdings, setHoldings] = useState<LiveHolding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        // 1. Fetch DB Data
        const [summaryData, dbHoldings] = await Promise.all([
          getPortfolioSummary(),
          getPortfolioHoldings()
        ]);
        setSummary(summaryData);

        // 2. Fetch Live Market Prices for each holding
        const liveHoldingsPromises = dbHoldings.map(async (h) => {
          let currentPrice = null;
          try {
            if (h.market_type === 'stock') {
              const quote = await getStockPrice(h.symbol);
              currentPrice = quote.price;
            } else if (h.market_type === 'crypto') {
              const quote = await getCryptoPrice(h.symbol);
              currentPrice = quote.price;
            }
          } catch (e) {
            console.error(`Could not fetch live price for ${h.symbol}`);
          }

          // 3. Do the P&L Math!
          const avgPrice = parseFloat(h.avg_buy_price.toString());
          let pnlDollar = null;
          let pnlPercent = null;

          if (currentPrice !== null) {
            const currentTotalValue = currentPrice * h.quantity;
            const originalCost = avgPrice * h.quantity;
            pnlDollar = currentTotalValue - originalCost;
            pnlPercent = (pnlDollar / originalCost) * 100;
          }

          return { ...h, currentPrice, pnlDollar, pnlPercent };
        });

        const enrichedHoldings = await Promise.all(liveHoldingsPromises);
        setHoldings(enrichedHoldings);

      } catch (err) {
        console.error("Fetch Error:", err);
        setError("Could not load portfolio data.");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold text-white tracking-tight">Portfolio</h1>
        <p className="text-slate-400 text-sm">Real-time overview of your capital and investments.</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm rounded-xl">{error}</div>}

      {/* Summary Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          [...Array(3)].map((_, i) => <div key={i} className="h-32 bg-slate-900/50 rounded-xl animate-pulse" />)
        ) : (
          <>
            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-widest font-semibold mb-2">Available Cash</p>
              <p className="text-3xl font-bold text-green-400">${summary?.balance?.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? '0.00'}</p>
            </div>
            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-widest font-semibold mb-2">Total Invested</p>
              <p className="text-3xl font-bold text-white">${summary?.total_invested?.toLocaleString(undefined, { minimumFractionDigits: 2 }) ?? '0.00'}</p>
            </div>
            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-widest font-semibold mb-2">Active Assets</p>
              <p className="text-3xl font-bold text-blue-400">{summary?.holdings_count ?? 0}</p>
            </div>
          </>
        )}
      </div>

      {/* Holdings Table (STOCK-86) */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-800/50 text-slate-400 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-medium">Asset</th>
              <th className="px-6 py-4 font-medium text-right">Quantity</th>
              <th className="px-6 py-4 font-medium text-right">Avg Buy Price</th>
              <th className="px-6 py-4 font-medium text-right">Current Price</th>
              <th className="px-6 py-4 font-medium text-right">Total Return (P&L)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {loading ? (
              <tr><td colSpan={5} className="px-6 py-10 text-center text-slate-500">Loading assets...</td></tr>
            ) : holdings.length > 0 ? (
              holdings.map((h) => {
                const avgPrice = parseFloat(h.avg_buy_price.toString());
                // New UI Logic for neutral zero
                let pnlColor = 'text-slate-500'; // Default to neutral grey
                let pnlSign = '';

                if (h.pnlDollar !== null) {
                  if (h.pnlDollar > 0.01) {
                    pnlColor = 'text-green-400';
                    pnlSign = '+';
                  } else if (h.pnlDollar < -0.01) {
                    pnlColor = 'text-red-400';
                    pnlSign = '-'; // Note: Math.abs below will handle the negative sign
                  }
                }

                return (
                  <tr key={h.symbol} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-white">{h.symbol}</span>
                        <span className="text-[10px] text-slate-500 uppercase">{h.market_type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right text-slate-300 font-mono">{h.quantity}</td>
                    <td className="px-6 py-4 text-right text-slate-300 font-mono">${avgPrice.toFixed(2)}</td>
                    <td className="px-6 py-4 text-right text-white font-bold font-mono">
                      {h.currentPrice ? `$${h.currentPrice.toFixed(2)}` : 'Loading...'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {h.pnlDollar !== null ? (
                        <div className={`flex flex-col ${pnlColor} font-mono font-bold`}>
                          <span>{pnlSign}${Math.abs(h.pnlDollar).toFixed(2)}</span>
                          <span className="text-xs">{pnlSign}{h.pnlPercent?.toFixed(2)}%</span>
                        </div>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr><td colSpan={5} className="px-6 py-20 text-center text-slate-500 italic">No assets owned.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PortfolioPage;

