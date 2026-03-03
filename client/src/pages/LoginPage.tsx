import { Link } from 'react-router-dom'
import LoginForm from '../components/LoginForm'

function LoginPage() {
  return (
    <div className="min-h-screen bg-navy text-text flex flex-col">

      <header className="w-full px-6 md:px-16 py-4 flex items-center justify-between border-b border-border bg-navy/95 sticky top-0 z-50">
        <Link to="/" className="text-xl font-extrabold tracking-tight">
          Stock<span className="text-blue">Rush</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted">No account yet?</span>
          <Link to="/register" className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue hover:bg-blue-dim text-white transition-colors">
            Sign Up Free
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-text">Welcome back</h1>
            <p className="text-sm text-muted mt-1">Sign in to your StockRush account</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6 shadow-lg">
            <LoginForm initialMode="login" />
          </div>
          <p className="text-xs text-muted text-center">
            Paper trading simulator · No real money involved
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage