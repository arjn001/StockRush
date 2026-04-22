import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="text-center space-y-4">
        <div className="inline-flex rounded-full border border-blue/20 bg-blue/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-blue">
        Error 404
       </div>
        <h1 className="text-6xl font-extrabold text-text">Page Not Found</h1>
        <p className="text-muted max-w-sm mx-auto">
        The page you're looking for doesn't exist or has been moved.
        </p>
        <Link
          to="/dashboard"
          className="inline-block mt-4 px-6 py-2.5 rounded-xl bg-blue text-white text-sm font-semibold hover:bg-blue/90 transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
export default NotFoundPage;
