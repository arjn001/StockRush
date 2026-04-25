import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useCurrentUser } from '../../../client/src/hooks/useCurrentUser';

// Mock type for User
interface User {
  id: string;
  email: string;
  username: string;
  balance: number;
}

describe('useCurrentUser Hook', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should return null when no user is stored in localStorage', () => {
    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toBeNull();
  });

  it('should return parsed user object when valid user JSON is in localStorage', () => {
    const mockUser: User = {
      id: '123',
      email: 'user@example.com',
      username: 'testuser',
      balance: 10000,
    };

    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toEqual(mockUser);
    expect(result.current?.id).toBe('123');
    expect(result.current?.email).toBe('user@example.com');
  });

  it('should return null when localStorage contains corrupted JSON', () => {
    localStorage.setItem('user', '{invalid json}');

    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toBeNull();
  });

  it('should return null when localStorage contains empty string', () => {
    localStorage.setItem('user', '');

    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toBeNull();
  });

  it('should handle malformed JSON gracefully without throwing', () => {
    localStorage.setItem('user', 'this is not valid json at all');

    expect(() => {
      renderHook(() => useCurrentUser());
    }).not.toThrow();

    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toBeNull();
  });

  it('should parse user with additional properties', () => {
    const mockUser = {
      id: '456',
      email: 'another@example.com',
      username: 'anotheruser',
      balance: 5000,
      preferences: {
        theme: 'dark',
        notifications: true,
      },
    };

    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toEqual(mockUser);
    expect((result.current as any).preferences.theme).toBe('dark');
  });

  it('should return the same object reference on re-render (memoization)', () => {
    const mockUser: User = {
      id: '789',
      email: 'memo@example.com',
      username: 'memouser',
      balance: 15000,
    };

    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result, rerender } = renderHook(() => useCurrentUser());
    const firstResult = result.current;

    // Re-render without changing localStorage
    rerender();

    const secondResult = result.current;
    expect(firstResult).toBe(secondResult); // Same reference
  });

  it('should handle user object with null properties', () => {
    const mockUser = {
      id: '111',
      email: null,
      username: 'nulluser',
      balance: 0,
    };

    localStorage.setItem('user', JSON.stringify(mockUser));

    const { result } = renderHook(() => useCurrentUser());
    expect(result.current).toEqual(mockUser);
    expect(result.current?.email).toBeNull();
  });

  it('should parse user with different balance values', () => {
    const userWithHighBalance: User = {
      id: '222',
      email: 'rich@example.com',
      username: 'richuser',
      balance: 999999,
    };

    localStorage.setItem('user', JSON.stringify(userWithHighBalance));

    const { result } = renderHook(() => useCurrentUser());
    expect(result.current?.balance).toBe(999999);
  });
});
