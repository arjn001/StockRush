import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-green-500">404</h1>
        <p className="text-gray-400 mt-4 mb-6">Page not found.</p>
        <Link to="/" className="text-green-500 hover:underline">
          Go back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default NotFoundPage;