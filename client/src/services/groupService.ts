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

function authHeader() {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` };
}

export async function listMyGroups(): Promise<Group[]> {
  const res = await fetch('/api/v1/groups', { headers: authHeader() });
  const data = await res.json();
  return data.groups ?? [];
}

export async function getGroup(id: string): Promise<GroupDetail> {
  const res = await fetch(`/api/v1/groups/${id}`, { headers: authHeader() });
  return res.json();
}

export async function getGroupLeaderboard(id: string): Promise<GroupLeaderboardRow[]> {
  const res = await fetch(`/api/v1/leaderboard?group=${id}`, { headers: authHeader() });
  const data = await res.json();
  return data.leaderboard ?? [];
}

export async function createGroup(input: {
  name: string;
  description?: string;
  startingBalance?: number;
}): Promise<Group> {
  const res = await fetch('/api/v1/groups', {
    method: 'POST',
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return res.json();
}

export async function inviteToGroup(
  id: string,
  email: string
): Promise<{ invitationId: string; acceptUrl: string; mailed: boolean }> {
  const res = await fetch(`/api/v1/groups/${id}/invitations`, {
    method: 'POST',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return res.json();
}

export async function acceptInvitation(token: string): Promise<{ groupId: string }> {
  const res = await fetch(`/api/v1/groups/invitations/${token}/accept`, {
    method: 'POST',
    headers: authHeader(),
  });
  if (!res.ok) throw { status: res.status };
  return res.json();
}

export async function leaveGroup(id: string): Promise<void> {
  await fetch(`/api/v1/groups/${id}/leave`, {
    method: 'POST',
    headers:authHeader(),
  });
}