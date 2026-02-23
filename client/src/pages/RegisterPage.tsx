import LandingInfo from '../components/LandingInfo'
import LoginForm from '../components/LoginForm'

function RegisterPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-gray-900 rounded-2xl shadow-lg flex flex-col md:flex-row overflow-hidden">
        <div className="md:w-1/2 p-8 flex flex-col justify-center bg-gray-900">
          <LandingInfo />
        </div>
        <div className="md:w-1/2 p-8 flex flex-col justify-center bg-gray-800">
          <LoginForm initialMode="signup" />
        </div>
      </div>
    </div>
  )
}
export default RegisterPage