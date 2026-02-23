import SPChart from '../components/SPChart'
import LoginForm from '../components/LoginForm'

function RegisterPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-gray-900 rounded-2xl shadow-lg flex flex-col md:flex-row overflow-hidden">
        {/* Left Panel — S&P 500 Interactive Chart */}
        <div className="md:w-1/2 p-8 flex flex-col justify-center bg-gray-900">
          <SPChart />
        </div>
        {/* Right Panel — Sign-Up / Login Form */}
        <div className="md:w-1/2 p-8 flex flex-col justify-center bg-gray-800">
          <LoginForm initialMode="signup" />
        </div>
      </div>
    </div>
  )
}
export default RegisterPage