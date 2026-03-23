import { getAuthHeaders } from './authService';

export interface ExternalLearningResource {
  id: string;
  queryCategory?: string;
  objective: string;
  status: 'ok' | 'empty' | 'error';
  reason: string | null;
  title: string | null;
  summary: string | null;
  imageUrl: string | null;
  articleUrl: string | null;
  source: string | null;
  publishedAt: string | null;
  relatedMarket: {
    symbol: string;
    name: string;
    price: number;
    change_24h: number;
    market_type: 'stock' | 'etf' | 'index' | 'crypto';
    resolutionSource: 'alias' | 'ticker-pattern' | 'fallback';
    matchedOn: string;
  } | null;
  moderation: {
    status: 'pending' | 'approved' | 'rejected';
    reviewedBy: string | null;
    reviewedAt: string | null;
  } | null;
}

export async function getExternalLearningResources(focus?: string): Promise<ExternalLearningResource[]> {
  const params = new URLSearchParams();
  if (focus?.trim()) {
    params.set('focus', focus.trim());
  }

  const endpoint = params.toString()
    ? `/api/v1/learning/external-resources?${params.toString()}`
    : '/api/v1/learning/external-resources';

  const response = await fetch(endpoint, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch external learning resources');
  }

  const data = await response.json();
  return data.resources;
}

export async function reviewExternalLearningResource(
  resourceId: string,
  articleUrl: string,
  status: 'approved' | 'rejected'
): Promise<void> {
  const response = await fetch('/api/v1/learning/external-resources/review', {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify({ resourceId, articleUrl, status }),
  });

  if (!response.ok) {
    throw new Error('Failed to review external learning resource');
  }
}
