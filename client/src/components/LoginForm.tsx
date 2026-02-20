import { useState } from 'react'

function LoginForm() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')

  return (
    <div>
      <div className="flex">
        <button
          type="button"
          onClick={() => setMode('login')}
          className={mode === 'login' ? 'active' : ''}
        >
          Log In
        </button>+
        <button
          type="button"
          onClick={() => setMode('signup')}
          className={mode === 'signup' ? 'active' : ''}
        >
          Sign Up
        </button>
      </div>

      <form>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
          />
        </div>

        {mode === 'signup' && (
          <div>
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
            />
          </div>
        )}

        <button type="submit">
          {mode === 'login' ? 'Log In' : 'Sign Up'}
        </button>
      </form>
    </div>
  )
}

export default LoginForm
