export interface ExternalLearningResource {
  id: string;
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

export async function getExternalLearningResources(): Promise<ExternalLearningResource[]> {
  const response = await fetch('/api/v1/learning/external-resources', {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch external learning resources');
  }

  const data = await response.json();
  return data.resources;
}
