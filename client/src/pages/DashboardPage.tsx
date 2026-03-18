import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardGrid from '../components/dashboard/DashboardGrid'
import { getPortfolioSummary, type PortfolioSummary } from '../services/portfolioService'

const quickLinks = [
  { label: 'Browse Markets', href: '/markets', desc: 'Live stock and crypto prices' },
  { label: 'My Portfolio',   href: '/portfolio', desc: 'Track your holdings' },
  { label: 'Watchlist',      href: '/watchlist', desc: 'Assets you are watching' },
  { label: 'Leaderboard',    href: '/leaderboard', desc: 'See where you rank' },
]

function DashboardPage() {
  const [summary, setSummary] = useState<PortfolioSummary | null>(null)
  const [loading, setLoading] = useState(true)

  const raw = localStorage.getItem('user')
  const user = raw ? JSON.parse(raw) : null

  useEffect(() => {
    async function fetchDashboardStats() {
      try {
        const data = await getPortfolioSummary()
        setSummary(data)
      } catch (err) {
        console.error("Failed to fetch dashboard stats:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchDashboardStats()
  }, [])

  // Helper to format currency
  const formatCurrency = (val: number) => 
    val.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-text">
          Welcome back{user ? `, ${user.username}` : ''}
        </h1>
        <p className="text-sm text-muted mt-1">Here is your portfolio overview.</p>
      </div>

      {/* Stats row - Updated for STOCK-96 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Live Balance */}
        <div className="rounded-xl border border-green/20 bg-green/5 p-5">
          <div className="text-xs text-muted uppercase tracking-widest mb-2">Available Balance</div>
          <div className="text-3xl font-extrabold text-green">
            {loading ? '...' : formatCurrency(summary?.balance ?? 0)}
          </div>
          <div className="text-xs text-muted mt-1">Paper trading cash</div>
        </div>

        {/* 2. Total Invested (Total Value) */}
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="text-xs text-muted uppercase tracking-widest mb-2">Total Invested</div>
          <div className="text-3xl font-extrabold text-blue">
            {loading ? '...' : formatCurrency(summary?.total_invested ?? 0)}
          </div>
          <div className="text-xs text-muted mt-1">Cost of all holdings</div>
        </div>

        {/* 3. Real Holdings Count */}
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="text-xs text-muted uppercase tracking-widest mb-2">Holdings</div>
          <div className="text-3xl font-extrabold text-text">
            {loading ? '...' : summary?.holdings_count ?? 0}
          </div>
          <div className="text-xs text-muted mt-1">Active positions</div>
        </div>

        {/* 4. Today's P&L Placeholder */}
        <div className="rounded-xl border border-border bg-surface p-5 opacity-80">
          <div className="text-xs text-muted uppercase tracking-widest mb-2">Today's P&L</div>
          <div className="text-3xl font-extrabold text-text">$0.00</div>
          <div className="text-xs text-muted mt-1">Coming soon</div>
        </div>
      </div>

      {/* Quick links */}
      <div>
        <h2 className="text-sm font-semibold text-muted uppercase tracking-widest mb-4">Quick Access</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLinks.map((l) => (
            <Link
              key={l.href}
              to={l.href}
              className="rounded-xl border border-border bg-surface hover:bg-surface-alt p-4 space-y-1 transition-colors group"
            >
              <div className="text-sm font-semibold text-text group-hover:text-blue transition-colors">{l.label}</div>
              <div className="text-xs text-muted">{l.desc}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Widget Grid */}
      <DashboardGrid />
    </div>
  )
}

export default DashboardPage