import { useNavigate, useSearchParams } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import { login, register } from '../services/authService'
import {
  validateEmail,
  validatePassword,
  validateUsername,
  validateConfirmPassword,
} from '../utils/validators'

function LoginForm({ initialMode = 'login' }: { initialMode?: 'login' | 'signup' }) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  // Only honor same-origin paths so a `?redirect=https://evil.com` link
  // can't bounce a freshly authenticated user off-site.
  const redirectRaw = searchParams.get('redirect')
  const redirectTo = redirectRaw && redirectRaw.startsWith('/') ? redirectRaw : null
  
  // ── form field state ──────────────────────────────────
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // ── feedback state ────────────────────────────────────
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Switches between form modes and clears all feedback
  function switchMode(next: 'login' | 'signup') {
    setMode(next)
    setFieldErrors({})
    setServerError(null)
    setSuccessMsg(null)
  }

  // Run client-side validation; returns true if the form is valid
  function validate(): boolean {
    const errors: Record<string, string> = {}

    if (mode === 'signup') {
      const uErr = validateUsername(username)
      if (uErr) errors.username = uErr
    }

    const eErr = validateEmail(email)
    if (eErr) errors.email = eErr

    const pErr = validatePassword(password)
    if (pErr) errors.password = pErr

    if (mode === 'signup') {
      const cErr = validateConfirmPassword(password, confirmPassword)
      if (cErr) errors.confirmPassword = cErr
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setServerError(null)
    setSuccessMsg(null)

    if (!validate()) return

    setLoading(true)
    try {
      const res =
        mode === 'login'
          ? await login({ email, password })
          : await register({ username, email, password })

      // Store the JWT so protected routes can use it later
      localStorage.setItem('token', res.token)
      localStorage.setItem('user', JSON.stringify(res.user))
      if (redirectTo) {
        navigate(redirectTo, { replace: true });
      } else {
        const saved = localStorage.getItem('settings');
        const defaultPage = saved ? JSON.parse(saved).defaultPage ?? 'dashboard' : 'dashboard';
        navigate(`/${defaultPage}`, { replace: true });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong'
      setServerError(message)
    } finally {
      setLoading(false)
    }
  }

  function title() {
   return (mode === 'login' ? 'Get back to it!' : 'Start learning and investing!')
  }

  return (
    <div>
      <div className="flex items-start gap-3">
        <h1 className="text-xl font-bold text-text mb-4">{title()}</h1>
      </div>
      <div className="flex mb-6">
        <button
          type="button"
          onClick={() => switchMode('login')}
          className={`flex-1 py-2 text-sm font-medium rounded-l-lg border transition-colors ${
            mode === 'login'
              ? 'bg-blue text-white border-blue'
              : 'bg-navy text-muted border-border hover:bg-surface-alt'
          }`}
        >
          Log In
        </button>
        <button
          type="button"
          onClick={() => switchMode('signup')}
          className={`flex-1 py-2 text-sm font-medium rounded-r-lg border transition-colors ${
            mode === 'signup'
              ? 'bg-blue text-white border-blue'
              : 'bg-navy text-muted border-border hover:bg-surface-alt'
          }`}
        >
          Sign Up
        </button>
      </div>

      {/* ── server / success banners ─────────────────── */}
      {serverError && (
        <p className="mb-4 text-sm text-red">{serverError}</p>
      )}
      {successMsg && (
        <p className="mb-4 text-sm text-green">{successMsg}</p>
      )}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="email" className="block text-sm text-muted mb-1">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg bg-navy border border-border px-3 py-2 text-text placeholder:text-muted/40 focus:outline-none focus:border-blue focus:ring-1 focus:ring-blue"
          />
          {fieldErrors.email && <p className="mt-1 text-xs text-red">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm text-muted mb-1">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg bg-navy border border-border px-3 py-2 text-text placeholder:text-muted/40 focus:outline-none focus:border-blue focus:ring-1 focus:ring-blue"
          />
          {fieldErrors.password && <p className="mt-1 text-xs text-red">{fieldErrors.password}</p>}
        </div>

        {/* username (signup only) */}
        {mode === 'signup' && (
          <div>
            <label htmlFor="username" className="block text-sm text-muted mb-1">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg bg-navy border border-border px-3 py-2 text-text placeholder:text-muted/40 focus:outline-none focus:border-blue focus:ring-1 focus:ring-blue"
            />
            {fieldErrors.username && <p className="mt-1 text-xs text-red">{fieldErrors.username}</p>}
          </div>
        )}

        {/* confirm password (signup only) */}
        {mode === 'signup' && (
          <div>
            <label htmlFor="confirmPassword" className="block text-sm text-muted mb-1">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg bg-navy border border-border px-3 py-2 text-text placeholder:text-muted/40 focus:outline-none focus:border-blue focus:ring-1 focus:ring-blue"
            />
            {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-red">{fieldErrors.confirmPassword}</p>}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 rounded-lg bg-blue hover:bg-blue-dim disabled:opacity-50 text-white font-medium transition-colors"
        >
          {loading ? 'Please wait…' : mode === 'login' ? 'Log In' : 'Sign Up'}
        </button>
      </form>
    </div>
  )
}

export default LoginForm
