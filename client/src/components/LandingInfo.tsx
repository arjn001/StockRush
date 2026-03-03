/**
 * LandingInfo — "About StockRush" welcome panel shown on the login/register page.
 *
 * Explains what the platform does and highlights three key features.
 * Uses the brand palette defined in index.css (@theme tokens).
 */

function LandingInfo() {
  return (
    <section className="w-full h-full rounded-2xl border border-grape-light bg-grape/60 p-6 space-y-6 flex flex-col">
      {/* ── Brand title ──────────────────────────────── */}
      <h1 className="text-4xl font-extrabold tracking-tight">
        Stock<span className="text-celadon">Rush</span>
      </h1>

      {/* ── Headline + description ───────────────────── */}
      <div>
        <h2 className="text-2xl font-bold text-peach mb-2">About StockRush</h2>
        <p className="text-honeydew/80 leading-relaxed">
          StockRush is an educational trading simulator where you can learn how
          to invest without risking real money.
        </p>
      </div>

      {/* ── Feature highlights ───────────────────────── */}
      <ul className="space-y-4">
        <li className="flex items-start gap-3">
          <span className="flex-shrink-0 w-9 h-9 rounded-full bg-celadon/20 flex items-center justify-center text-celadon text-lg">💰</span>
          <div>
            <h3 className="font-semibold text-peach">$10,000 Fake Cash</h3>
            <p className="text-sm text-honeydew/70">
              Start with $10,000 in virtual money and build your investment
              portfolio risk-free.
            </p>
          </div>
        </li>

        <li className="flex items-start gap-3">
          <span className="flex-shrink-0 w-9 h-9 rounded-full bg-peony/20 flex items-center justify-center text-peony text-lg">🏆</span>
          <div>
            <h3 className="font-semibold text-peach">Competitive Leagues</h3>
            <p className="text-sm text-honeydew/70">
              Compete with friends in leagues, compare returns, and climb the
              leaderboard.
            </p>
          </div>
        </li>

        <li className="flex items-start gap-3">
          <span className="flex-shrink-0 w-9 h-9 rounded-full bg-peach/20 flex items-center justify-center text-peach text-lg">📊</span>
          <div>
            <h3 className="font-semibold text-peach">DIY Dashboards</h3>
            <p className="text-sm text-honeydew/70">
              Build your own dashboard with charts, watchlists, and real-time
              market data.
            </p>
          </div>
        </li>
      </ul>
    </section>
  )
}
export default LandingInfo