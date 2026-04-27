import { getAuthHeaders } from './authService';

// Postgres NUMERIC columns serialize to JSON as strings via node-pg to preserve
// precision; coerce them here so the rest of the app can rely on the typed
// `number` fields below.
const toNum = (v: unknown): number => (typeof v === 'number' ? v : Number(v));

export interface Group {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  owner_id: string;
  starting_balance: number;
  created_at: string;
}

export interface GroupMember {
  user_id: string;
  username: string;
  display_name: string | null;
  role: 'owner' | 'member';
  joined_at: string;
}

export interface GroupDetail extends Group {
  members: GroupMember[];
}

export interface GroupLeaderboardRow {
  id: string;
  username: string;
  display_name: string | null;
  total_value: number;
  starting_balance: number;
  return_pct: number;
  rank: number;
}

const normalizeGroup = <T extends { starting_balance: unknown }>(g: T): T =>
  ({ ...g, starting_balance: toNum(g.starting_balance) });

const normalizeRow = (r: GroupLeaderboardRow): GroupLeaderboardRow => ({
  ...r,
  total_value: toNum(r.total_value),
  starting_balance: toNum(r.starting_balance),
  return_pct: toNum(r.return_pct),
});

export async function listMyGroups(): Promise<Group[]> {
  const res = await fetch('/api/v1/groups', { headers: getAuthHeaders() });
  const data = await res.json();
  return (data.groups ?? []).map(normalizeGroup);
}

export async function getGroup(id: string): Promise<GroupDetail> {
  const res = await fetch(`/api/v1/groups/${id}`, { headers: getAuthHeaders() });
  const data = await res.json();
  return normalizeGroup(data.group);
}

export async function getGroupLeaderboard(id: string): Promise<GroupLeaderboardRow[]> {
  const res = await fetch(`/api/v1/leaderboard?group=${id}`, { headers: getAuthHeaders() });
  const data = await res.json();
  return (data.leaderboard ?? []).map(normalizeRow);
}

export async function createGroup(input: {
  name: string;
  description?: string;
  startingBalance?: number;
}): Promise<Group> {
  const res = await fetch('/api/v1/groups', {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(input),
  });
  const data = await res.json();
  return normalizeGroup(data.group);
}

export async function inviteToGroup(
  id: string,
  email: string
): Promise<{ invitationId: string; acceptUrl: string; mailed: boolean }> {
  const res = await fetch(`/api/v1/groups/${id}/invitations`, {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email }),
  });
  return res.json();
}

export async function acceptInvitation(token: string): Promise<{ groupId: string }> {
  const res = await fetch(`/api/v1/groups/invitations/${token}/accept`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    // Surface the API envelope so the page can render structured errors
    // (e.g. EMAIL_MISMATCH carries the expected recipient address).
    let body: { code?: string; details?: { expectedEmail?: string } } = {};
    try { body = await res.json(); } catch { /* non-JSON body */ }
    throw { status: res.status, code: body.code, details: body.details };
  }
  return res.json();
}

export async function leaveGroup(id: string): Promise<void> {
  await fetch(`/api/v1/groups/${id}/leave`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
}