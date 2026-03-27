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
  Nikola: '/niko.jpg',
  Aleena: '/aleena.jpg',
};

const RANK_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32', '#6c2191', '#f555b8'];
const RANK_LABELS = ['🥇', '🥈', '🥉', '4th', '5th'];

function LeaderboardPage() {
   // leaderboard data from backend
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // get auth token from local storage
    const token = localStorage.getItem('token');
    fetch('/api/v1/leaderboard', {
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
  }, []);

  if (loading) return <div className="p-6 text-white">Loading leaderboard...</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);
