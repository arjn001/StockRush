import { NavLink } from 'react-router-dom'

function Navbar() {
  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
      <div className="text-xl font-bold">
        Stock<span className="text-green-500">Rush</span>
      </div>
      <div className="flex gap-6">
        <NavLink to="/" end className={({ isActive }) => isActive ? "text-green-500" : "text-gray-400 hover:text-white"}>
          Dashboard
        </NavLink>
        <NavLink to="/markets" className={({ isActive }) => isActive ? "text-green-500" : "text-gray-400 hover:text-white"}>
          Markets
        </NavLink>
        <NavLink to="/portfolio" className={({ isActive }) => isActive ? "text-green-500" : "text-gray-400 hover:text-white"}>
          Portfolio
        </NavLink>
        <NavLink to="/watchlist" className={({ isActive }) => isActive ? "text-green-500" : "text-gray-400 hover:text-white"}>
          Watchlist
        </NavLink>
        <NavLink to="/leaderboard" className={({ isActive }) => isActive ? "text-green-500" : "text-gray-400 hover:text-white"}>
          Leaderboard
        </NavLink>
      </div>
    </nav>
  )
}

export default Navbar