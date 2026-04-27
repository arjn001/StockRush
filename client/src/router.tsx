import { createBrowserRouter } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import AssetDetailPage from './pages/AssetDetailPage';
import DashboardPage from './pages/DashboardPage';
import LearnPage from './pages/LearnPage';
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
import SettingsPage from './pages/SettingsPage';
import GroupsPage from './pages/GroupsPage';
import GroupDetailPage from './pages/GroupDetailPage';
import AcceptInvitePage from './pages/AcceptInvitePage';

const router = createBrowserRouter([

  //public pages - no layout wrapper
  { path: '/',         element: <LandingPage /> },
  { path: '/login',    element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },


  //authenticated app - wrapped in AppLayout which includes navbar/sidebar and auth check + outlet 
  {
    path: '/',
    element: <AppLayout />,
    children: [
    {
      element: <ProtectedRoute />,
      children: [
    
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'learn', element: <LearnPage /> },
      { path: 'markets', element: <MarketsPage /> },
      { path: 'markets/:type/:symbol', element: <AssetDetailPage /> },
      { path: 'portfolio', element: <PortfolioPage /> },
      { path: 'watchlist', element: <WatchlistPage /> },
      { path: 'leaderboard', element: <LeaderboardPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'groups', element: <GroupsPage /> },
      { path: 'groups/:id', element: <GroupDetailPage /> },
      { path: 'groups/invite/:token', element: <AcceptInvitePage /> },
    ],
  },
],
},
  {path: '*', element: <NotFoundPage /> },
]);

export default router;
