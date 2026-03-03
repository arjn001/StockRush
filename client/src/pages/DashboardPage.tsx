import { Link } from 'react-router-dom'

const quickLinks = [
  { label: 'Browse Markets', href: '/markets', desc: 'Live stock and crypto prices' },
  { label: 'My Portfolio',   href: '/portfolio', desc: 'Track your holdings' },
  { label: 'Watchlist',      href: '/watchlist', desc: 'Assets you are watching' },
  { label: 'Leaderboard',    href: '/leaderboard', desc: 'See where you rank' },
]

function DashboardPage() {
  const raw  = localStorage.getItem('user')
  const user = raw ? JSON.parse(raw) : null
  const balance = user
    ? parseFloat(user.balance).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
    : '$10,000.00'

  return (
    <div className="space-y-8">

      <div>
        <h1 className="text-2xl font-bold text-text">
          Welcome back{user ? `, ${user.username}` : ''}
        </h1>
        <p className="text-sm text-muted mt-1">Here is your portfolio overview.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-green/20 bg-green/5 p-5">
          <div className="text-xs text-muted uppercase tracking-widest mb-2">Virtual Balance</div>
          <div className="text-3xl font-extrabold text-green">{balance}</div>
          <div className="text-xs text-muted mt-1">Paper trading cash</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="text-xs text-muted uppercase tracking-widest mb-2">XP Points</div>
          <div className="text-3xl font-extrabold text-blue">{user?.xp ?? 0}</div>
          <div className="text-xs text-muted mt-1">Earned through trading</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="text-xs text-muted uppercase tracking-widest mb-2">Level</div>
          <div className="text-3xl font-extrabold text-text">{user?.level ?? 1}</div>
          <div className="text-xs text-muted mt-1">Keep trading to level up</div>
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

      {/* Placeholder */}
      <div className="rounded-xl border border-border bg-surface p-10 text-center text-muted text-sm">
        Portfolio performance chart coming soon
      </div>
    </div>
  )
}

export default DashboardPage