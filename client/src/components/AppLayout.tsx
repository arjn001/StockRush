import { Outlet } from 'react-router-dom'

function AppLayout() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Navbar goes here in Task 2 */}
      <main className="p-6">
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout
