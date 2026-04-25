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

  const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1750, 3000, 5000, 8000, 12000];
  const LEVEL_LABELS = ['Rookie', 'Beginner', 'Trader', 'Analyst', 'Pro', 'Expert', 'Elite', 'Veteran', 'Master', 'Legend'];

  const levelIndex = Math.min(user.level - 1, LEVEL_THRESHOLDS.length - 1);
  const currentLevelXP = LEVEL_THRESHOLDS[levelIndex];
  const nextLevelXP = LEVEL_THRESHOLDS[levelIndex + 1] ?? null;
  const levelLabel = LEVEL_LABELS[levelIndex] ?? 'Legend';
  const xpIntoLevel = user.xp - currentLevelXP;
  const xpRange = nextLevelXP != null ? nextLevelXP - currentLevelXP : 1;
  const progressPct = nextLevelXP != null ? Math.min(100, Math.round((xpIntoLevel / xpRange) * 100)) : 100;
  const xpToNext = nextLevelXP != null ? nextLevelXP - user.xp : 0;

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
                onClick={() => {
                  setIsEditing(false);
                  setUser((prevUser) => prevUser ? { ...prevUser, username: editName } : prevUser);
                }}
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

        {/* Email */}
        <div className="mb-6 pb-6 border-b border-border/50">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
            Email
          </p>
          <p className="text-text">{user.email}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          {/* Balance */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
              Balance
            </p>
            <p className="text-2xl font-bold text-text">
              ${user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

          {/* Member Since */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted mb-2">
              Member Since
            </p>
            <p className="text-text">{memberSinceDate}</p>
          </div>
        </div>

        {/* XP & Level Progress */}
        <div className="rounded-lg border border-blue/20 bg-blue/5 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-sm font-semibold uppercase tracking-wide text-muted">Level {user.level}</span>
              <span className="ml-2 text-sm font-bold text-blue">{levelLabel}</span>
            </div>
            <span className="text-sm text-muted">{user.xp.toLocaleString()} XP</span>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-alt overflow-hidden">
            <div
              className="h-full rounded-full bg-blue transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="text-xs text-muted">{xpIntoLevel.toLocaleString()} / {xpRange.toLocaleString()} XP</span>
            {nextLevelXP != null ? (
              <span className="text-xs text-muted">{xpToNext.toLocaleString()} XP to Level {user.level + 1}</span>
            ) : (
              <span className="text-xs text-blue font-semibold">Max Level!</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;