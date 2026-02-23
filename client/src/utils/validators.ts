/**
 * Client-side validation helpers.
 * Rules match the server-side checks in authControllers.js and
 * the contract in docs/api-contracts/auth-endpoints.md.
 */

export function validateEmail(email: string): string | null {
  if (!email) return 'Email is required';
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) return 'Please provide a valid email address';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required';
  if (password.length < 8)
    return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password))
    return 'Password must include an uppercase letter';
  if (!/[a-z]/.test(password))
    return 'Password must include a lowercase letter';
  if (!/\d/.test(password))
    return 'Password must include a number';
  return null;
}

export function validateUsername(username: string): string | null {
  if (!username) return 'Username is required';
  const re = /^[a-zA-Z0-9_]{3,50}$/;
  if (!re.test(username))
    return 'Username must be 3-50 characters, alphanumeric and underscores only';
  return null;
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string,
): string | null {
  if (!confirmPassword) return 'Please confirm your password';
  if (password !== confirmPassword) return 'Passwords do not match';
  return null;
}
