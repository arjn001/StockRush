import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, test, expect, vi } from 'vitest';

import DashboardPage from '../pages/DashboardPage';
import MarketsPage from '../pages/MarketsPage';
import PortfolioPage from '../pages/PortfolioPage';
import WatchlistPage from '../pages/WatchlistPage';
import LeaderboardPage from '../pages/LeaderboardPage';
import ProfilePage from '../pages/ProfilePage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import NotFoundPage from '../pages/NotFoundPage';

// Mock child components used by LoginPage and RegisterPage
// so routing tests stay isolated from API calls or complex UI
vi.mock('../components/LoginForm', () => ({
  default: ({ initialMode }: { initialMode?: string }) => (
    <div data-testid="login-form">
      {initialMode === 'signup' ? 'Sign Up Form' : 'Login Form'}
    </div>
  ),
}));

vi.mock('../components/LandingInfo', () => ({
  default: () => <div data-testid="landing-info">Landing Info</div>,
}));

vi.mock('../components/MarketPreview', () => ({
  default: () => <div data-testid="market-preview">Market Preview</div>,
}));

/**
 * Route configuration mirroring src/router.tsx.
 * Uses createMemoryRouter so we can control the initial URL in tests.
 */
const routes = [
  {
    path: '/',
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'markets', element: <MarketsPage /> },
      { path: 'portfolio', element: <PortfolioPage /> },
      { path: 'watchlist', element: <WatchlistPage /> },
      { path: 'leaderboard', element: <LeaderboardPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '*', element: <NotFoundPage /> },
];

/** Render the app at a given route using an in-memory router */
function renderWithRouter(initialRoute: string) {
  const router = createMemoryRouter(routes, {
    initialEntries: [initialRoute],
  });
  return render(<RouterProvider router={router} />);
}

// ─── Route Rendering ────────────────────────────────────────────────

describe('Route Rendering', () => {
  test('renders DashboardPage at "/"', () => {
    renderWithRouter('/');
    expect(
      screen.getByRole('heading', { name: /dashboard/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/portfolio overview/i)).toBeInTheDocument();
  });

  test('renders MarketsPage at "/markets"', () => {
    renderWithRouter('/markets');
    expect(
      screen.getByRole('heading', { name: /markets/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/stocks and crypto/i)).toBeInTheDocument();
  });

  test('renders PortfolioPage at "/portfolio"', () => {
    renderWithRouter('/portfolio');
    expect(
      screen.getByRole('heading', { name: /portfolio/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/holdings and performance/i)).toBeInTheDocument();
  });

  test('renders WatchlistPage at "/watchlist"', () => {
    renderWithRouter('/watchlist');
    expect(
      screen.getByRole('heading', { name: /watchlist/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/saved assets/i)).toBeInTheDocument();
  });

  test('renders LeaderboardPage at "/leaderboard"', () => {
    renderWithRouter('/leaderboard');
    expect(
      screen.getByRole('heading', { name: /leaderboard/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/top traders/i)).toBeInTheDocument();
  });

  test('renders ProfilePage at "/profile"', () => {
    renderWithRouter('/profile');
    expect(
      screen.getByRole('heading', { name: /profile/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/trading stats/i)).toBeInTheDocument();
  });

  test('renders LoginPage at "/login"', () => {
    renderWithRouter('/login');
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
    expect(screen.getByText('Login Form')).toBeInTheDocument();
  });

  test('renders RegisterPage at "/register"', () => {
    renderWithRouter('/register');
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
    expect(screen.getByText('Sign Up Form')).toBeInTheDocument();
  });
});

// ─── 404 Not Found ──────────────────────────────────────────────────

describe('404 Not Found', () => {
  test('renders NotFoundPage for an unknown route', () => {
    renderWithRouter('/this-does-not-exist');
    expect(
      screen.getByRole('heading', { name: /404/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/page not found/i)).toBeInTheDocument();
  });

  test('renders NotFoundPage for a deeply nested unknown route', () => {
    renderWithRouter('/some/random/deep/path');
    expect(
      screen.getByRole('heading', { name: /404/i })
    ).toBeInTheDocument();
  });

  test('NotFoundPage contains a link back to the dashboard', () => {
    renderWithRouter('/unknown');
    const link = screen.getByRole('link', { name: /go back to dashboard/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/');
  });
});

// ─── Navigation Behavior ────────────────────────────────────────────

describe('Navigation Behavior', () => {
  test('login page renders its three-column layout components', () => {
    renderWithRouter('/login');
    expect(screen.getByTestId('landing-info')).toBeInTheDocument();
    expect(screen.getByTestId('market-preview')).toBeInTheDocument();
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
  });

  test('register page renders with signup mode', () => {
    renderWithRouter('/register');
    expect(screen.getByTestId('landing-info')).toBeInTheDocument();
    expect(screen.getByTestId('market-preview')).toBeInTheDocument();
    // RegisterPage passes initialMode="signup" to LoginForm
    expect(screen.getByText('Sign Up Form')).toBeInTheDocument();
  });

  test('each dashboard child route renders distinct content', () => {
    const childRoutes = [
      { path: '/markets', heading: /markets/i },
      { path: '/portfolio', heading: /portfolio/i },
      { path: '/watchlist', heading: /watchlist/i },
      { path: '/leaderboard', heading: /leaderboard/i },
      { path: '/profile', heading: /profile/i },
    ];

    for (const { path, heading } of childRoutes) {
      const { unmount } = renderWithRouter(path);
      expect(
        screen.getByRole('heading', { name: heading })
      ).toBeInTheDocument();
      unmount();
    }
  });

  test('login and register do not render dashboard heading', () => {
    const { unmount: unmountLogin } = renderWithRouter('/login');
    expect(
      screen.queryByRole('heading', { name: /dashboard/i })
    ).not.toBeInTheDocument();
    unmountLogin();

    const { unmount: unmountRegister } = renderWithRouter('/register');
    expect(
      screen.queryByRole('heading', { name: /dashboard/i })
    ).not.toBeInTheDocument();
    unmountRegister();
  });
});

// ─── Route Structure ────────────────────────────────────────────────

describe('Route Structure', () => {
  test('all expected routes resolve without errors', () => {
    const allRoutes = [
      '/',
      '/markets',
      '/portfolio',
      '/watchlist',
      '/leaderboard',
      '/profile',
      '/login',
      '/register',
    ];

    for (const path of allRoutes) {
      const { unmount } = renderWithRouter(path);
      // Should not render the 404 page
      expect(
        screen.queryByRole('heading', { name: /404/i })
      ).not.toBeInTheDocument();
      unmount();
    }
  });

  test('invalid routes always show 404, never a valid page', () => {
    const invalidRoutes = [
      '/settings',
      '/admin',
      '/dashboard',
      '/login/extra',
      '/markets/details',
    ];

    for (const path of invalidRoutes) {
      const { unmount } = renderWithRouter(path);
      expect(
        screen.getByRole('heading', { name: /404/i })
      ).toBeInTheDocument();
      unmount();
    }
  });
});