import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'

function AppLayout() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      { <Navbar />}
      <main className="p-6">
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout
