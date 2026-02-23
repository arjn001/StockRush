// Auth API types — mirrors docs/api-contracts/auth-endpoints.md

export interface User {
  id: string;
  username: string;
  email: string;
  balance: number;
  xp: number;
  level: number;
  created_at: string;
}

// ── Request bodies ──────────────────────────────────────

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

// ── Response bodies ─────────────────────────────────────

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export interface AuthErrorResponse {
  error: string;
}
