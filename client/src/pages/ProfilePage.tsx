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
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');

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
        {/* Username Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-semibold uppercase tracking-wide text-muted">
              Display Name
            </label>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="text-xs px-3 py-1 bg-blue/15 text-blue rounded hover:bg-blue/25 transition"
              >
                Edit
              </button>
            )}
          </div>

          {isEditing ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="flex-1 px-3 py-2 bg-surface-alt border border-border rounded-lg text-text focus:outline-none focus:ring-2 focus:ring-blue/30"
              />
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 bg-blue text-white rounded-lg hover:bg-blue/90 transition"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditName(user.username);
                }}
                className="px-4 py-2 bg-surface-alt border border-border text-text rounded-lg hover:bg-surface transition"
              >
                Cancel
              </button>
            </div>
          ) : (
            <p className="text-lg font-semibold text-text">{user.username}</p>
          )}
        </div>
        {/* ...other profile sections... */}
      </div>
    </div>
  );
}

export default ProfilePage;