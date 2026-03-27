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