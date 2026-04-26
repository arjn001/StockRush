import { authenticatedFetch } from './authService';

export interface AISource {
  title: string;
  topic: string;
  type: 'lesson' | 'article';
}

export interface AIChatResponse {
  success: boolean;
  answer: string;
  sources: AISource[];
}

export async function askAI(message: string): Promise<AIChatResponse> {
  const res = await authenticatedFetch('/api/v1/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });

  const body = await res.json();

  if (!res.ok) {
    throw new Error(body.error || 'Failed to get AI response');
  }

  return body as AIChatResponse;
}
