import LandingInfo from '../components/LandingInfo'
import LoginForm from '../components/LoginForm'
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
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Welcome + About */}
        <div className="lg:col-span-1 flex flex-col justify-center space-y-6">
          <LandingInfo />
        </div>

        {/* Center: Market preview */}
        <div className="lg:col-span-1 flex flex-col justify-end">
          <MarketPreview />
        </div>

        {/* Right: Auth form */}
        <div className="lg:col-span-1 flex flex-col justify-center">
          <div className="rounded-2xl border border-grape-light bg-grape/80 p-8 shadow-lg">
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage