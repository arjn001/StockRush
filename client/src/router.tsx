import { createBrowserRouter } from 'react-router-dom';
import AssetDetailPage from './pages/AssetDetailPage';
import DashboardPage from './pages/DashboardPage';
import MarketsPage from './pages/MarketsPage';
import PortfolioPage from './pages/PortfolioPage';
import WatchlistPage from './pages/WatchlistPage';
import LeaderboardPage from './pages/LeaderboardPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    element: <AppLayout />,
    children: [
    {
      element: <ProtectedRoute />,
      children: [
    
      { index: true, element: <DashboardPage /> },
      { path: 'markets', element: <MarketsPage /> },
      { path: 'markets/:type/:symbol', element: <AssetDetailPage /> },
      { path: 'portfolio', element: <PortfolioPage /> },
      { path: 'watchlist', element: <WatchlistPage /> },
      { path: 'leaderboard', element: <LeaderboardPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
],
},
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '*', element: <NotFoundPage /> },
]);

export default router;