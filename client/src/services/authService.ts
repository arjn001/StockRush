import type { RegisterRequest, LoginRequest, AuthResponse, AuthErrorResponse } from '../types/auth';

const BASE_URL = '/api/v1/auth';

function getStoredToken(): string {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('No token found. Please log in.');
  }

  return token;
}

export function getAuthHeaders(headers: HeadersInit = {}): Headers {
  const authHeaders = new Headers(headers);
  authHeaders.set('Authorization', `Bearer ${getStoredToken()}`);

  return authHeaders;
}

export async function authenticatedFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  return fetch(input, {
    ...init,
    headers: getAuthHeaders(init.headers),
  });
}

/**
 * Parses an API response, throwing the server error message on non-OK status.
 */
async function handleResponse(res: Response): Promise<AuthResponse> {
  const body = await res.json();

  if (!res.ok) {
    const message = (body as AuthErrorResponse).error || 'Something went wrong';
    throw new Error(message);
  }

  return body as AuthResponse;
}

/**
 * POST /api/v1/auth/register
 */
export async function register(data: RegisterRequest): Promise<AuthResponse> {
  const res = await fetch(`${BASE_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  return handleResponse(res);
}

/**
 * POST /api/v1/auth/login
 */
export async function login(data: LoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  return handleResponse(res);
}
/**
 * GET /api/v1/auth/me
 * Fetches the current logged-in user's profile data
 * Requires valid JWT token in Authorization header
 */
export async function getMe(): Promise<AuthResponse> {
  const res = await authenticatedFetch(`${BASE_URL}/me`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  return handleResponse(res);
}
