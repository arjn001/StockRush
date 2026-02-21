import LandingInfo from '../components/LandingInfo'
import LoginForm from '../components/LoginForm'

function LoginPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center">
      <div className="w-full max-w-sm bg-gray-900 rounded-2xl p-8 shadow-lg">
        <h1 className="text-3xl font-bold text-center mb-6">
          Stock<span className="text-green-500">Rush</span>
        </h1>
        <LandingInfo/>
        <LoginForm />
      </div>
    </div>
  )
}

export default LoginPage