/**
 * Leaderboard Controller
 * Author: Angelica
 * STOCK-97
 * 
 * Currently uses hardcoded team data for demo.
 * To make live: replace TEAM_DATA with a real DB query joining
 * users + portfolios + portfolio_snapshots.
 */

// Mock data for leaderboard (replace with real DB query in production)
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

// Hardcoded team data, swapping this out for real results later
const TEAM_DATA = [
  { username: 'Angelica', display_name: 'Angelica G.', total_value: 12450.00, starting_balance: 10000 },
  { username: 'Arjun', display_name: 'Arjun G.', total_value: 11890.00, starting_balance: 10000 },
  { username: 'Sampada', display_name: 'Sampada N.', total_value: 11200.00, starting_balance: 10000 },
  { username: 'Nikola', display_name: 'Nikola M.', total_value: 10950.00, starting_balance: 10000 },
  { username: 'Aleena', display_name: 'Aleena T.', total_value: 10400.00, starting_balance: 10000 },
];

const getLeaderboard = async (req, res) => {
  try {

// get username, display name, and portfolio value
// join users and portfolios tables
// sort by highest portfolio value

    const ranked = TEAM_DATA
      .map((user, index) => ({
        rank: index + 1,
        username: user.username,
        display_name: user.display_name,
        total_value: user.total_value,
        // calculate return percentage
        return_pct: (((user.total_value - user.starting_balance) / user.starting_balance) * 100).toFixed(2),
      }))
      // sort users by highest portfolio value
      .sort((a, b) => b.total_value - a.total_value)
      .map((user, index) => ({ ...user, rank: index + 1 }));

          return res.json({ leaderboard: ranked });
  } catch (err) {
    console.error('Leaderboard error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
};

module.exports = { getLeaderboard };