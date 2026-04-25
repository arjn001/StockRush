import { useEffect, useState } from 'react';
import { getPortfolioSummary, getPortfolioHoldings, getPortfolioSnapshots, type PortfolioSummary, type Holding } from '../services/portfolioService';
import { getStockPrice, getCryptoPrice } from '../services/marketService';
import { getTradeHistory } from '../services/tradeService';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis } from 'recharts';
import type { Trade } from '../types/trade';
import AssetChart from '../components/AssetChart'; // <-- Import Niko's Chart
import type { PricePoint } from '../services/marketService';

// We create a new interface that combines the DB holding + the Live Price
interface LiveHolding extends Holding {
  currentPrice: number | null;
  pnlDollar: number | null;
  pnlPercent: number | null;
}

type Tab = 'holdings' | 'history';
type TimeFrame = '1d' | '1w' | '1m' | '3m' | 'all';

const TIME_FRAMES: { key: TimeFrame; label: string }[] = [
  { key: '1d', label: '1D' },
  { key: '1w', label: '1W' },
  { key: '1m', label: '1M' },
  { key: '3m', label: '3M' },
  { key: 'all', label: 'All' },
];

function getSinceDate(tf: TimeFrame): string | undefined {
  if (tf === 'all') return undefined;
  const now = new Date();
  if (tf === '1d') now.setDate(now.getDate() - 1);
  else if (tf === '1w') now.setDate(now.getDate() - 7);
  else if (tf === '1m') now.setMonth(now.getMonth() - 1);
  else if (tf === '3m') now.setMonth(now.getMonth() - 3);
  return now.toISOString();
}

function PortfolioPage() {
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [holdings, setHoldings] = useState<LiveHolding[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [snapshots, setSnapshots] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [tradesLoading, setTradesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('holdings');
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('all');

  useEffect(() => {
    async function fetchData() {
      try {
        // 1. Fetch DB Data
        const [summaryData, dbHoldings, snapshotsData] = await Promise.all([
          getPortfolioSummary(),
          getPortfolioHoldings(),
          getPortfolioSnapshots()
        ]);
        setSummary(summaryData);
        setSnapshots(snapshotsData);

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
          } catch{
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

  // Fetch trade history when the user switches to the history tab or changes the time frame
  useEffect(() => {
    if (activeTab !== 'history') return;

    async function fetchTrades() {
      setTradesLoading(true);
      try {
        const data = await getTradeHistory(getSinceDate(timeFrame));
        setTrades(data);
      } catch (err) {
        console.error('Trade history error:', err);
        setError('Could not load trade history.');
      } finally {
        setTradesLoading(false);
      }
    }

    fetchTrades();
  }, [activeTab, timeFrame]);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold text-white tracking-tight">Portfolio</h1>
        <p className="text-slate-400 text-sm">Real-time overview of your capital and investments.</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm rounded-xl">{error}</div>}

      {/* Summary Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {loading ? (
          [...Array(4)].map((_, i) => <div key={i} className="h-32 bg-slate-900/50 rounded-xl animate-pulse" />)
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
            {/* Net P&L Card */}
            {(() => {
              const netPnlDollar = holdings.reduce((sum, h) => sum + (h.pnlDollar ?? 0), 0);
              const netPnlPercent = summary?.total_invested && summary.total_invested > 0
                ? (netPnlDollar / summary.total_invested) * 100
                : 0;
              const isPositive = netPnlDollar > 0.01;
              const isNegative = netPnlDollar < -0.01;
              const pnlColor = isPositive ? 'text-green-400' : isNegative ? 'text-red-400' : 'text-slate-400';
              const sign = isPositive ? '+' : '';
              return (
                <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
                  <p className="text-slate-500 text-xs uppercase tracking-widest font-semibold mb-2">Net Return (P&amp;L)</p>
                  <p className={`text-3xl font-bold ${pnlColor}`}>{sign}${Math.abs(netPnlDollar).toFixed(2)}</p>
                  <p className={`text-sm font-medium mt-1 ${pnlColor}`}>{sign}{netPnlPercent.toFixed(2)}%</p>
                </div>
              );
            })()}
            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-sm">
              <p className="text-slate-500 text-xs uppercase tracking-widest font-semibold mb-2">Active Assets</p>
              <p className="text-3xl font-bold text-blue-400">{summary?.holdings_count ?? 0}</p>
            </div>
          </>
        )}
      </div>

      {/* Portfolio Performance Chart (STOCK-94) */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 shadow-sm">
              {loading ? (
                <div className="h-[300px] w-full flex items-center justify-center text-slate-500 animate-pulse bg-slate-800/20 rounded-lg">
                  Loading performance data...
                </div>
              ) : (
                <AssetChart
                  prices={snapshots}
                  height={300}
                />
              )}
            </div>
            {/* Asset Allocation Chart */}
      {!loading && holdings.length > 0 && (
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 shadow-sm">
          <h2 className="text-white font-semibold text-lg mb-4">Asset Allocation</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={holdings.map(h => ({
                  name: h.symbol,
                  value: h.currentPrice ? parseFloat(h.quantity.toString()) * h.currentPrice : parseFloat(h.avg_buy_price.toString()) * parseFloat(h.quantity.toString())
                }))}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                dataKey="value"
                label={({ name, percent }: { name?: string; percent?: number }) => `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`}
              >
                {holdings.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'][index % 6]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`$${Number(value).toFixed(2)}`, 'Value']} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
      {/* Sector Exposure Bar Chart */}
      {!loading && holdings.length > 0 && (
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 shadow-sm">
          <h2 className="text-white font-semibold text-lg mb-4">Sector Exposure</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart
              data={holdings.map(h => ({
                name: h.symbol,
                value: h.currentPrice
                  ? parseFloat(h.quantity.toString()) * h.currentPrice
                  : parseFloat(h.avg_buy_price.toString()) * parseFloat(h.quantity.toString()),
                type: h.market_type
              }))}
              margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
            >
              <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 12 }} />
              <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${Number(v).toFixed(0)}`} />
              <Tooltip formatter={(value) => [`$${Number(value).toFixed(2)}`, 'Value']} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {holdings.map((h, index) => (
                  <Cell
                    key={`bar-${index}`}
                    fill={h.market_type === 'crypto' ? '#f59e0b' : '#3b82f6'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="w-3 h-3 rounded-sm bg-blue-500" />
              Stocks
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="w-3 h-3 rounded-sm bg-amber-500" />
              Crypto
            </div>
          </div>
        </div>
      )}

{/* CSV Export Button */}
      {!loading && holdings.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={() => {
              const headers = ['Symbol', 'Market Type', 'Quantity', 'Avg Buy Price', 'Current Price', 'P&L ($)', 'P&L (%)'];
              const rows = holdings.map(h => [
                h.symbol,
                h.market_type,
                h.quantity,
                parseFloat(h.avg_buy_price.toString()).toFixed(2),
                h.currentPrice?.toFixed(2) ?? 'N/A',
                h.pnlDollar?.toFixed(2) ?? 'N/A',
                h.pnlPercent?.toFixed(2) ?? 'N/A'
              ]);
              const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
              const blob = new Blob([csv], { type: 'text/csv' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'portfolio.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-sm font-medium rounded-lg border border-slate-700 transition-colors"
          >
            ⬇ Export CSV
          </button>
        </div>
      )}
      
      {/* Tab Toggle */}
      <div className="flex gap-1 bg-slate-900 rounded-xl border border-slate-800 p-1 w-fit">
        <button
          onClick={() => setActiveTab('holdings')}
          className={`px-5 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'holdings'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Holdings
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-5 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === 'history'
              ? 'bg-slate-800 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Trade History
        </button>
      </div>

      {/* Holdings Table */}
      {activeTab === 'holdings' && (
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
      )}

      {/* Trade History Table */}
      {activeTab === 'history' && (
        <>
        {/* Time Frame Selector */}
        <div className="flex gap-1 bg-slate-900 rounded-xl border border-slate-800 p-1 w-fit">
          {TIME_FRAMES.map((tf) => (
            <button
              key={tf.key}
              onClick={() => setTimeFrame(tf.key)}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                timeFrame === tf.key
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
        <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-800/50 text-slate-400 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-medium">Date/Time</th>
                <th className="px-6 py-4 font-medium">Symbol</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">Side</th>
                <th className="px-6 py-4 font-medium text-right">Quantity</th>
                <th className="px-6 py-4 font-medium text-right">Price</th>
                <th className="px-6 py-4 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {tradesLoading ? (
                <tr><td colSpan={7} className="px-6 py-10 text-center text-slate-500">Loading trades...</td></tr>
              ) : trades.length > 0 ? (
                trades.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 text-slate-300 text-sm">
                      {new Date(t.executed_at).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                      })}
                    </td>
                    <td className="px-6 py-4 font-bold text-white">{t.symbol}</td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] text-slate-500 uppercase">{t.market_type}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-semibold ${t.side === 'buy' ? 'text-green-400' : 'text-red-400'}`}>
                        {t.side === 'buy' ? 'Buy' : 'Sell'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-slate-300 font-mono">{Number(t.quantity)}</td>
                    <td className="px-6 py-4 text-right text-slate-300 font-mono">${Number(t.price).toFixed(2)}</td>
                    <td className="px-6 py-4 text-right text-white font-bold font-mono">${Number(t.total).toFixed(2)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-slate-500 italic">No trades yet. Execute a buy or sell to see your history here.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

export default PortfolioPage;
