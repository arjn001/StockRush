import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom'

function Navbar() {
  const navigate = useNavigate()
  const [alertsOpen, setAlertsOpen] = useState(false)

  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  });

  // Listen for storage events dispatched after a trade
  useEffect(() => {
    const handleStorage = () => {
      const raw = localStorage.getItem('user');
      setUser(raw ? JSON.parse(raw) : null);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  function handleLogout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/', { replace: true })
  }

  const link = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${isActive ? 'text-blue' : 'text-muted hover:text-text'}`

  return (
    <nav className="bg-surface border-b border-border px-6 py-3 flex items-center justify-between sticky top-0 z-50">
      <div className="text-lg font-extrabold tracking-tight">
        Stock<span className="text-blue">Rush</span>
      </div>

      <div className="flex items-center gap-6">
        <NavLink to="/dashboard"   end className={link}>Dashboard</NavLink>
        <NavLink to="/learn"           className={link}>Learn</NavLink>
        <NavLink to="/markets"         className={link}>Markets</NavLink>
        <NavLink to="/portfolio"       className={link}>Portfolio</NavLink>
        <NavLink to="/watchlist"       className={link}>Watchlist</NavLink>
        <NavLink to="/leaderboard"     className={link}>Leaderboard</NavLink>
      </div>

      <div className="flex items-center gap-4">
        {user && (
          <>
            <div className="px-3 py-1.5 rounded-lg border border-green/20 bg-green/5 text-right">
              <div className="text-xs text-muted">Balance</div>
              <div className="text-sm font-bold text-green">
                ${parseFloat(user.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <NavLink to="/profile" className="text-sm text-muted hover:text-text transition-colors">
              @{user.username}
            </NavLink>
          </>
        )}
        <button
          onClick={handleLogout}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border text-muted hover:text-text hover:bg-surface-alt transition-colors"
        >
          Log Out
        </button>
        <button
  type="button"
  onClick={() => setAlertsOpen(!alertsOpen)}
  className="relative p-2 rounded-lg hover:bg-surface-alt transition-colors"
>
  <span className="text-lg">🔔</span>
  {alertsOpen && (
    <div className="absolute right-0 top-10 w-64 rounded-2xl border border-border bg-surface shadow-xl p-4 z-50">
      <h3 className="text-sm font-semibold text-text mb-3">Price Alerts</h3>
      <p className="text-xs text-muted">No active alerts. Set alerts from your Watchlist!</p>
    </div>
  )}
</button>
      </div>
    </nav>
  )
}

export default Navbar
