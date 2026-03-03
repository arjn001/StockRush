import { Link } from 'react-router-dom'

const features = [
  {
    title: '$10,000 Virtual Cash',
    desc: 'Every account starts with $10K in paper money. Trade freely without any financial risk.',
    accent: 'text-green',
    border: 'border-green/20',
    bg: 'bg-green/5',
  },
  {
    title: 'Live Market Data',
    desc: 'Real stock and crypto prices streamed from live APIs. Practice in actual market conditions.',
    accent: 'text-blue',
    border: 'border-blue/20',
    bg: 'bg-blue/5',
  },
  {
    title: 'Leaderboard',
    desc: 'Compete with others. See who turns their $10K into the most. Rankings update in real time.',
    accent: 'text-green',
    border: 'border-green/20',
    bg: 'bg-green/5',
  },
  {
    title: 'Portfolio Analytics',
    desc: 'Charts, watchlists, and trade history — your complete trading dashboard in one place.',
    accent: 'text-blue',
    border: 'border-blue/20',
    bg: 'bg-blue/5',
  },
]

const stats = [
  { value: '$10,000', label: 'Starting Balance' },
  { value: '0%', label: 'Risk' },
  { value: 'Live', label: 'Market Prices' },
]

function LandingPage() {
  return (
    <div className="min-h-screen bg-navy text-text flex flex-col">

      {/* ── Navbar ─────────────────────────────────────── */}
      <header className="w-full px-6 md:px-16 py-4 flex items-center justify-between border-b border-border sticky top-0 z-50 bg-navy/95 backdrop-blur-sm">
        <div className="text-xl font-extrabold tracking-tight">
          Stock<span className="text-blue">Rush</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="px-4 py-2 text-sm font-medium text-muted hover:text-text transition-colors"
          >
            Log In
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue hover:bg-blue-dim text-white transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────── */}
      <section className="flex-1 w-full max-w-6xl mx-auto px-6 md:px-16 pt-24 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

        {/* Left */}
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-green/30 bg-green/10 text-green text-xs font-semibold uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-green animate-pulse" />
            Paper Trading · No Real Money
          </div>

          <h1 className="text-5xl md:text-6xl font-extrabold leading-tight tracking-tight">
            Learn to trade.<br />
            <span className="text-blue">Risk nothing.</span>
          </h1>

          <p className="text-lg text-muted leading-relaxed max-w-md">
            StockRush gives you{' '}
            <span className="text-green font-semibold">$10,000 in virtual cash</span>{' '}
            to trade real stocks and crypto with live prices. No real money involved.
          </p>

          {/* Stats */}
          <div className="flex gap-10 py-4 border-t border-b border-border">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="text-2xl font-bold text-text">{s.value}</div>
                <div className="text-xs text-muted mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="px-6 py-3 rounded-lg bg-blue hover:bg-blue-dim text-white font-semibold text-sm transition-colors"
            >
              Start for Free
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-lg border border-border hover:bg-surface-alt text-muted hover:text-text font-semibold text-sm transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Right — mock terminal card */}
        <div className="rounded-2xl border border-border bg-surface p-6 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted uppercase tracking-widest">Portfolio Value</span>
            <span className="text-xs text-green font-medium">Market Open</span>
          </div>
          <div className="text-4xl font-extrabold text-text">$10,000.00</div>
          <div className="text-sm text-green font-medium">+$0.00 (0.00%) today</div>

          <div className="border-t border-border pt-4 space-y-3">
            {[
              { ticker: 'AAPL', name: 'Apple Inc.', price: '$189.42', change: '+1.24%', up: true },
              { ticker: 'TSLA', name: 'Tesla Inc.', price: '$242.18', change: '-0.87%', up: false },
              { ticker: 'BTC', name: 'Bitcoin', price: '$67,240', change: '+2.31%', up: true },
              { ticker: 'NVDA', name: 'NVIDIA Corp.', price: '$878.35', change: '+3.10%', up: true },
            ].map((row) => (
              <div key={row.ticker} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-surface-alt border border-border flex items-center justify-center text-xs font-bold text-blue">
                    {row.ticker.slice(0, 2)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-text">{row.ticker}</div>
                    <div className="text-xs text-muted">{row.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-text">{row.price}</div>
                  <div className={`text-xs font-medium ${row.up ? 'text-green' : 'text-red'}`}>{row.change}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Link
              to="/register"
              className="block w-full py-2.5 rounded-lg bg-blue hover:bg-blue-dim text-white text-sm font-semibold text-center transition-colors"
            >
              Start Trading Free
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features ───────────────────────────────────── */}
      <section className="w-full border-t border-border bg-surface py-20 px-6 md:px-16">
        <div className="max-w-6xl mx-auto">
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-text">Everything you need to learn investing</h2>
            <p className="text-muted text-sm mt-2">Built for students. Inspired by real trading platforms.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((f) => (
              <div key={f.title} className={`rounded-xl border ${f.border} ${f.bg} p-5 space-y-2`}>
                <h3 className={`font-semibold text-sm ${f.accent}`}>{f.title}</h3>
                <p className="text-xs text-muted leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bottom CTA ─────────────────────────────────── */}
      <section className="w-full py-20 px-6 md:px-16 text-center">
        <div className="max-w-lg mx-auto space-y-5">
          <h2 className="text-2xl font-bold">Ready to start?</h2>
          <p className="text-muted text-sm">Create your free account and get $10,000 in virtual cash instantly.</p>
          <Link
            to="/register"
            className="inline-block px-8 py-3 rounded-lg bg-blue hover:bg-blue-dim text-white font-semibold text-sm transition-colors"
          >
            Create Free Account
          </Link>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────── */}
      <footer className="border-t border-border py-5 px-6 text-center text-xs text-muted">
        © 2026 StockRush · Paper trading simulator · Not real financial advice
      </footer>
    </div>
  )
}

export default LandingPage