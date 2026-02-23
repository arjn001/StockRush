import type { RegisterRequest, LoginRequest, AuthResponse, AuthErrorResponse } from '../types/auth';

const BASE_URL = '/api/v1/auth';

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
