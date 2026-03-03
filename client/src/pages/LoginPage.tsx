import LoginForm from '../components/LoginForm'
import LandingInfo from '../components/LandingInfo'
import MarketPreview from '../components/MarketPreview'

/**
 * LoginPage — full-screen landing layout.
 *
 * Three columns on large screens (stack on mobile):
 *   1. Welcome / About (LandingInfo)
 *   2. Market snapshot placeholder (MarketPreview)
 *   3. Login / Sign-up form (LoginForm)
 */
function LoginPage() {
  return (
    <div className="min-h-screen bg-grape-dark text-honeydew flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Left: Welcome + About */}
        <div className="flex">
          <LandingInfo />
        </div>

        {/* Center: Market preview */}
        <div className="flex">
          <MarketPreview />
        </div>

        {/* Right: Auth form */}
        <div className="flex">
          <div className="w-full rounded-2xl border border-grape-light bg-grape/80 p-8 shadow-lg flex flex-col">
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage