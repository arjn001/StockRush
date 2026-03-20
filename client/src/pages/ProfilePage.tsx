/**
 * ProfilePage — Display user profile, stats, and edit options.
 */

import { useState, useEffect } from 'react';
import { getMe } from '../services/authService';
import type { User } from '../types/auth';

function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getMe();
      setUser(response.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-surface-alt rounded w-1/3"></div>
          <div className="h-4 bg-surface-alt rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4">
          <p className="text-red-500">{error}</p>
          <button
            onClick={fetchUserProfile}
            className="mt-2 px-4 py-2 bg-blue text-white rounded-lg hover:bg-blue/90"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8">
        <p className="text-muted">No user data found.</p>
      </div>
    );
  }

  const memberSinceDate = new Date(user.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text">Profile</h1>
        <p className="text-muted mt-1">Manage your account and view trading stats</p>
      </div>

      {/* Profile Card */}
      <div className="rounded-lg border border-border bg-surface p-6 max-w-2xl">
        {/* Username */}
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
            Display Name
          </p>
          <p className="text-lg font-semibold text-text">{user.username}</p>
        </div>

        {/* Email */}
        <div className="mb-6 pb-6 border-b border-border/50">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
            Email
          </p>
          <p className="text-text">{user.email}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-6">
          {/* Balance */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
              Balance
            </p>
            <p className="text-2xl font-bold text-text">
              ${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

          {/* Level */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
              Level
            </p>
            <p className="text-2xl font-bold text-blue">{user.level}</p>
          </div>

          {/* XP */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
              Total XP
            </p>
            <p className="text-2xl font-bold text-text">{user.xp.toLocaleString()}</p>
          </div>

          {/* Member Since */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
              Member Since
            </p>
            <p className="text-text">{memberSinceDate}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;