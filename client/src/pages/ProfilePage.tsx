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

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-text">Profile</h1>
      <p className="text-muted mt-1">Manage your account and view trading stats</p>
    </div>
  );
}

export default ProfilePage;