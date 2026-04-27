import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getGroup, getGroupLeaderboard, inviteToGroup, leaveGroup, type GroupDetail, type GroupLeaderboardRow } from '../services/groupService';

function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [leaderboard, setLeaderboard] = useState<GroupLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [inviteResult, setInviteResult] = useState<{ acceptUrl: string; mailed: boolean } | null>(null);
  const [inviting, setInviting] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);

  const currentUserId = JSON.parse(localStorage.getItem('user') ?? '{}').id ?? '';

  useEffect(() => {
    if (!id) return;
    Promise.all([getGroup(id), getGroupLeaderboard(id)])
      .then(([g, lb]) => { setGroup(g); setLeaderboard(lb); })
      .catch(() => setError('Failed to load group'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleInvite() {
    if (!id || !email.trim()) return;
    setInviting(true);
    try {
      const result = await inviteToGroup(id, email);
      setInviteResult(result);
      setEmail('');
    } catch {
      setError('Failed to send invite');
    } finally {
      setInviting(false);
    }
  }

  async function handleLeave() {
    if (!id) return;
    try {
      await leaveGroup(id);
      navigate('/groups');
    } catch {
      setError("Owners can't leave their own group.");
    }
    setShowLeaveModal(false);
  }

  if (loading) return <div className="p-8 text-muted">Loading group...</div>;
  if (error && !group) return <div className="p-8 text-red-400">{error}</div>;
  if (!group) return null;

  const isOwner = group.members.find(m => m.user_id === currentUserId)?.role === 'owner';

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-text">{group.name}</h1>
            {group.description && <p className="text-muted text-sm mt-1">{group.description}</p>}
            <p className="text-muted text-xs mt-2">Starting balance: ${group.starting_balance.toLocaleString()} · {isOwner ? 'Owner' : 'Member'}</p>
          </div>
          <button
            onClick={() => setShowLeaveModal(true)}
            className="px-4 py-2 border border-red-500/30 text-red-400 text-sm rounded-xl hover:bg-red-500/10 transition-colors"
          >
            Leave Group
          </button>
        </div>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm rounded-xl">{error}</div>}

      {/* Invite Section (owner only) */}
      {isOwner && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
          <h2 className="text-text font-semibold text-lg">Invite Members</h2>
          <div className="flex gap-3">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              className="flex-1 bg-navy border border-border rounded-lg px-3 py-2 text-text text-sm focus:outline-none focus:border-blue"
            />
            <button
              onClick={handleInvite}
              disabled={inviting || !email.trim()}
              className="px-4 py-2 bg-blue text-white text-sm font-semibold rounded-xl hover:bg-blue-dim disabled:opacity-50 transition-colors"
            >
              {inviting ? 'Sending...' : 'Send Invite'}
            </button>
          </div>
          {inviteResult && (
            <div className={`p-4 rounded-xl text-sm ${inviteResult.mailed ? 'bg-green/10 border border-green/20 text-green' : 'bg-blue/10 border border-blue/20 text-blue'}`}>
              {inviteResult.mailed ? 'Invite email sent!' : 'Email failed — share this link instead:'}
              <div className="flex items-center gap-2 mt-2">
                <code className="text-xs bg-navy px-2 py-1 rounded flex-1 truncate">{inviteResult.acceptUrl}</code>
                <button
                  onClick={() => navigator.clipboard.writeText(inviteResult.acceptUrl)}
                  className="px-3 py-1 bg-blue text-white text-xs rounded-lg hover:bg-blue-dim transition-colors"
                >
                  Copy
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Members */}
      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <div className="p-6 border-b border-border">
          <h2 className="text-text font-semibold text-lg">Members</h2>
        </div>
        <table className="w-full">
          <thead className="bg-surface-alt text-muted text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-3 text-left">Member</th>
              <th className="px-6 py-3 text-left">Role</th>
              <th className="px-6 py-3 text-right">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {group.members.map((m) => (
              <tr key={m.user_id} className="hover:bg-surface-alt/30 transition-colors">
                <td className="px-6 py-4">
                  <p className="text-text font-semibold">{m.display_name || m.username}</p>
                  <p className="text-muted text-xs">@{m.username}</p>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${m.role === 'owner' ? 'bg-blue/20 text-blue' : 'bg-surface-alt text-muted'}`}>
                    {m.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-right text-muted text-sm">
                  {new Date(m.joined_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Group Leaderboard */}
      {leaderboard.length > 0 && (
        <div className="bg-surface border border-border rounded-xl overflow-hidden">
          <div className="p-6 border-b border-border">
            <h2 className="text-text font-semibold text-lg">Group Leaderboard</h2>
            <p className="text-muted text-xs mt-1">Ranked by % return against ${group.starting_balance.toLocaleString()} starting balance</p>
          </div>
          <table className="w-full">
            <thead className="bg-surface-alt text-muted text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 text-left">Rank</th>
                <th className="px-6 py-3 text-left">Trader</th>
                <th className="px-6 py-3 text-right">% Return</th>
                <th className="px-6 py-3 text-right">Portfolio Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {leaderboard.map((row) => (
                <tr key={row.id} className="hover:bg-surface-alt/30 transition-colors">
                  <td className="px-6 py-4 text-text font-bold">#{row.rank}</td>
                  <td className="px-6 py-4">
                    <p className="text-text font-semibold">{row.display_name || row.username}</p>
                    <p className="text-muted text-xs">@{row.username}</p>
                  </td>
                  <td className={`px-6 py-4 text-right font-bold text-lg ${row.return_pct >= 0 ? 'text-green' : 'text-red'}`}>
                    {row.return_pct >= 0 ? '+' : ''}{row.return_pct.toFixed(2)}%
                  </td>
                  <td className="px-6 py-4 text-right text-muted font-mono">
                    ${row.total_value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Leave Confirmation Modal */}
      {showLeaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface border border-border rounded-2xl p-8 w-full max-w-sm space-y-4">
            <h2 className="text-text font-bold text-xl">Leave Group?</h2>
            <p className="text-muted text-sm">
              {isOwner ? "Owners can't leave their own group. Transfer ownership or delete the group first." : `Are you sure you want to leave ${group.name}?`}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowLeaveModal(false)} className="flex-1 px-4 py-2 border border-border text-muted rounded-xl text-sm hover:text-text transition-colors">
                Cancel
              </button>
              {!isOwner && (
                <button onClick={handleLeave} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 transition-colors">
                  Leave
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GroupDetailPage;