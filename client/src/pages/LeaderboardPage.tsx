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