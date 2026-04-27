import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listMyGroups, createGroup, type Group } from '../services/groupService';

function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startingBalance, setStartingBalance] = useState('10000');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    listMyGroups()
      .then(setGroups)
      .catch(() => setError('Failed to load groups'))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate() {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const group = await createGroup({
        name,
        description: description || undefined,
        startingBalance: parseFloat(startingBalance) || 10000,
      });
      console.log('Created group response:', group);
      navigate(`/groups/${group.id}`);
    } catch {
      setError('Failed to create group');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text tracking-tight">Groups</h1>
          <p className="text-muted text-sm mt-1">Compete privately with friends and classmates.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-blue text-white text-sm font-semibold rounded-xl hover:bg-blue-dim transition-colors"
        >
          + Create Group
        </button>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/20 p-4 text-red-400 text-sm rounded-xl">{error}</div>}

      {loading ? (
        <div className="text-muted text-center py-20">Loading groups...</div>
      ) : groups.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted text-lg mb-2">You're not in any groups yet.</p>
          <p className="text-muted text-sm">Create one or paste an invite link to join.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((g) => (
            <div
              key={g.id}
              onClick={() => navigate(`/groups/${g.id}`)}
              className="bg-surface border border-border rounded-xl p-6 cursor-pointer hover:bg-surface-alt transition-colors"
            >
              <h2 className="text-text font-bold text-lg">{g.name}</h2>
              {g.description && <p className="text-muted text-sm mt-1">{g.description}</p>}
              <p className="text-muted text-xs mt-3">Starting balance: ${g.starting_balance.toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}

      {/* Create Group Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface border border-border rounded-2xl p-8 w-full max-w-md space-y-4">
            <h2 className="text-text font-bold text-xl">Create a Group</h2>
            <div>
              <label className="text-muted text-sm block mb-1">Group Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-navy border border-border rounded-lg px-3 py-2 text-text text-sm focus:outline-none focus:border-blue"
                placeholder="e.g. CS3398 Class"
              />
            </div>
            <div>
              <label className="text-muted text-sm block mb-1">Description (optional)</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-navy border border-border rounded-lg px-3 py-2 text-text text-sm focus:outline-none focus:border-blue"
                placeholder="What's this group about?"
              />
            </div>
            <div>
              <label className="text-muted text-sm block mb-1">Starting Balance ($)</label>
              <input
                type="number"
                value={startingBalance}
                onChange={(e) => setStartingBalance(e.target.value)}
                className="w-full bg-navy border border-border rounded-lg px-3 py-2 text-text text-sm focus:outline-none focus:border-blue"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-border text-muted rounded-xl text-sm hover:text-text transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={creating || !name.trim()}
                className="flex-1 px-4 py-2 bg-blue text-white rounded-xl text-sm font-semibold hover:bg-blue-dim disabled:opacity-50 transition-colors"
              >
                {creating ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GroupsPage;