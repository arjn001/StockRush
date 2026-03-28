import { getAuthHeaders } from './authService';
import type { DashboardWidget } from '../types/dashboard';

const BASE_URL = '/api/v1/dashboard';

export interface SavedLayout {
  widgets: DashboardWidget[];
  schemaVersion: number;
}

export async function getDashboardLayout(): Promise<SavedLayout | null> {
  const res = await fetch(`${BASE_URL}/layout`, {
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
  });
  if (!res.ok) throw new Error('Failed to fetch dashboard layout');
  const data = await res.json();
  return data.layout;
}

export async function saveDashboardLayout(
  widgets: DashboardWidget[],
  schemaVersion: number
): Promise<void> {
  const res = await fetch(`${BASE_URL}/layout`, {
    method: 'PUT',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ widgets, schemaVersion }),
  });
  if (!res.ok) throw new Error('Failed to save dashboard layout');
}
