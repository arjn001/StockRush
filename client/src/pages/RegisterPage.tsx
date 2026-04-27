import { Link, useSearchParams } from 'react-router-dom'
import LoginForm from '../components/LoginForm'

function RegisterPage() {
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect') ?? ''
  const loginHref = redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login'
  const isInvite = redirect.startsWith('/groups/invite/')

  return (
    <div className="min-h-screen bg-navy text-text flex flex-col">

      <header className="w-full px-6 md:px-16 py-4 flex items-center justify-between border-b border-border bg-navy/95 sticky top-0 z-50">
        <Link to="/" className="text-xl font-extrabold tracking-tight">
          Stock<span className="text-blue">Rush</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted">Already have an account?</span>
          <Link to={loginHref} className="px-4 py-2 text-sm font-semibold rounded-lg border border-border hover:bg-surface-alt text-text transition-colors">
            Log In
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-text">Create your account</h1>
            <p className="text-sm text-muted mt-1">Get $10,000 in virtual cash instantly</p>
          </div>
          {isInvite && (
            <div className="rounded-lg border border-blue/30 bg-blue/10 px-4 py-3 text-sm text-blue">
              You're joining a friend on StockRush — sign up to accept your group invitation.
            </div>
          )}
          {/* $10K callout banner */}
          <div className="rounded-lg border border-green/20 bg-green/5 px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-green/10 border border-green/20 flex items-center justify-center text-green font-bold text-sm">$</div>
            <div>
              <p className="text-sm font-semibold text-green">$10,000 virtual balance included</p>
              <p className="text-xs text-muted mt-0.5">No real money. No credit card required.</p>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6 shadow-lg">
            <LoginForm initialMode="signup" />
          </div>
          <p className="text-xs text-muted text-center">
            Paper trading simulator · No real money involved
          </p>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage