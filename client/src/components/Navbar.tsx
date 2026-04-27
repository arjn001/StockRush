import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom'

function Navbar() {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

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
  const mobileLink = ({ isActive }: { isActive: boolean }) =>
  `block px-4 py-3 text-sm font-medium rounded-xl transition-colors ${isActive ? 'text-blue bg-blue/10' : 'text-muted hover:text-text hover:bg-surface-alt'}`
 
  return (
 <nav className="bg-surface border-b border-border px-6 py-3 sticky top-0 z-50">
 <div className="flex items-center justify-between">
      <div className="text-lg font-extrabold tracking-tight">
        Stock<span className="text-blue">Rush</span>
      </div>

      <div className="hidden md:flex items-center gap-6">
        <NavLink to="/dashboard"   end className={link}>Dashboard</NavLink>
        <NavLink to="/learn"           className={link}>Learn</NavLink>
        <NavLink to="/markets"         className={link}>Markets</NavLink>
        <NavLink to="/portfolio"       className={link}>Portfolio</NavLink>
        <NavLink to="/watchlist"       className={link}>Watchlist</NavLink>
        <NavLink to="/leaderboard"     className={link}>Leaderboard</NavLink>
        <NavLink to="/groups"          className={link}>Groups</NavLink>
        <NavLink to="/settings"        className={link}>Settings</NavLink>
      </div>

      <div className="hidden md:flex items-center gap-4">
        {user && (
          <>
            <div className="px-3 py-1.5 rounded-lg border border-green/20 bg-green/5 text-right">
              <div className="text-xs text-muted">Balance</div>
              <div className="text-sm font-bold text-green">
                ${parseFloat(user.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg border border-blue/20 bg-blue/5 text-center">
              <div className="text-xs text-muted">Lv.{user.level ?? 1}</div>
              <div className="text-sm font-bold text-blue">{(user.xp ?? 0).toLocaleString()} XP</div>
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
      </div>
      <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden flex flex-col gap-1.5 p-2 rounded-lg hover:bg-surface-alt transition-colors"
        >
          <span className={`block h-0.5 w-5 bg-text transition-transform ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block h-0.5 w-5 bg-text transition-opacity ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block h-0.5 w-5 bg-text transition-transform ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </div>
      {menuOpen && (
        <div className="md:hidden mt-3 pb-3 space-y-1 border-t border-border pt-3">
          <NavLink to="/dashboard" end className={mobileLink} onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
          <NavLink to="/learn" className={mobileLink} onClick={() => setMenuOpen(false)}>Learn</NavLink>
          <NavLink to="/markets" className={mobileLink} onClick={() => setMenuOpen(false)}>Markets</NavLink>
          <NavLink to="/portfolio" className={mobileLink} onClick={() => setMenuOpen(false)}>Portfolio</NavLink>
          <NavLink to="/watchlist" className={mobileLink} onClick={() => setMenuOpen(false)}>Watchlist</NavLink>
          <NavLink to="/leaderboard" className={mobileLink} onClick={() => setMenuOpen(false)}>Leaderboard</NavLink>
          <NavLink to="/watchlist" className={mobileLink} onClick={() => setMenuOpen(false)}>Watchlist</NavLink>
          <NavLink to="/groups" className={mobileLink} onClick={() => setMenuOpen(false)}>Groups</NavLink>
          <NavLink to="/settings" className={mobileLink} onClick={() => setMenuOpen(false)}>Settings</NavLink>
        </div>
      )}
    </nav>
  )
}

export default Navbar