import { useEffect, useState } from 'react';

// structure for each leaderboard user
interface LeaderboardEntry {
  rank: number;
  username: string;
  display_name: string;
  total_value: number;
  return_pct: string;
}

/// temporary photo map for demo
// will switch to real avatars from backend later, after demo..
const TEAM_PHOTOS: Record<string, string> = {
  Angelica: '/angelica.jpg',
  Arjun: '/arjun.jpg',
  Sampada: '/sampada.jpg',
  Nikola: '/nikola.jpg',
  Aleena: '/aleena.jpg',
};

const RANK_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32', '#6c2191', '#f555b8'];
const RANK_LABELS = ['🥇', '🥈', '🥉', '4th', '5th'];

type TimeFilter = 'daily' | 'weekly' | 'all-time';

const TIME_FILTERS: { key: TimeFilter; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'all-time', label: 'All Time' },
];

function LeaderboardPage() {
   // leaderboard data from backend
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

const [filter, setFilter] = useState<TimeFilter>('all-time');
const currentUsername = localStorage.getItem('username') ?? '';

  useEffect(() => {
    // get auth token from local storage
    const token = localStorage.getItem('token');
    fetch(`/api/v1/leaderboard?filter=${filter}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
         // save data to state
        setLeaderboard(data.leaderboard || []);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load leaderboard');
        setLoading(false);
      });
  }, [filter]);

  if (loading) return <div className="p-6 text-white">Loading leaderboard...</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-1">Leaderboard</h1>
      <p className="text-gray-400 mb-8">Team StockRush — Sprint Rankings</p>

      <div className="flex gap-1 bg-slate-900 rounded-xl border border-slate-800 p-1 w-fit mb-8">
  {TIME_FILTERS.map((tf) => (
    <button
      key={tf.key}
      onClick={() => setFilter(tf.key)}
      className={`px-5 py-2 text-sm font-medium rounded-lg transition-colors ${
        filter === tf.key
          ? 'bg-slate-800 text-white'
          : 'text-slate-400 hover:text-white'
      }`}
    >
      {tf.label}
    </button>
  ))}
</div>

      {/* top 3 podium */}
      <div className="flex justify-center items-end gap-6 mb-10">
        {[top3[1], top3[0], top3[2]].map((entry, i) => {
          if (!entry) return null;
          const podiumOrder = [1, 0, 2];
          const actualRank = podiumOrder[i];
          const heights = ['h-32', 'h-44', 'h-28'];
          return (
            <div key={entry.username} className="flex flex-col items-center">
              <img
                src={TEAM_PHOTOS[entry.username] || '/vite.svg'}
                alt={entry.display_name}
                className="w-16 h-16 rounded-full object-cover border-4 mb-2"
                style={{ borderColor: RANK_COLORS[actualRank] }}
              />
              <p className="text-white font-semibold text-sm">{entry.display_name}</p>
              <p className="text-green-400 text-xs mb-2">+{entry.return_pct}%</p>
              <div
                className={`w-24 ${heights[i]} rounded-t-lg flex items-center justify-center text-2xl`}
                style={{ backgroundColor: RANK_COLORS[actualRank] + '33', border: `2px solid ${RANK_COLORS[actualRank]}` }}
              >
                {RANK_LABELS[actualRank]}
              </div>
            </div>
          );
        })}
      </div>

      {/* full table */}
      <div className="bg-gray-900 rounded-xl overflow-hidden border border-gray-800">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400 text-sm">
              <th className="p-4 text-left">Rank</th>
              <th className="p-4 text-left">Trader</th>
              <th className="p-4 text-right">Portfolio Value</th>
              <th className="p-4 text-right">Return</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((entry) => (
              <tr key={entry.username} className={`border-b border-gray-800 transition-colors ${entry.username.toLowerCase() === currentUsername.toLowerCase() ? 'bg-blue-900/30 border-l-2 border-l-blue-500' : 'hover:bg-gray-800'}`}>
                <td className="p-4 text-white font-bold">{RANK_LABELS[entry.rank - 1] || entry.rank}</td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={TEAM_PHOTOS[entry.username] || '/vite.svg'}
                      alt={entry.display_name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <p className="text-white font-semibold">
                        {entry.display_name}
                         {entry.username.toLowerCase() === currentUsername.toLowerCase() && (
                           <span className="ml-2 text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">You</span>
                         )}
                        </p>
                      <p className="text-gray-400 text-xs">@{entry.username.toLowerCase()}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-right text-white font-mono">
                  ${entry.total_value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </td>
                <td className={`p-4 text-right font-semibold ${parseFloat(entry.return_pct) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {parseFloat(entry.return_pct) >= 0 ? '+' : ''}{entry.return_pct}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default LeaderboardPage;