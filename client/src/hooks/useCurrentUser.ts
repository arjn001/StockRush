import { useMemo } from 'react';
import type { User } from '../types/auth';

export function useCurrentUser(): User | null {
  const rawUser = localStorage.getItem('user');

  return useMemo(() => {
    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as User;
    } catch {
      return null;
    }
  }, [rawUser]);
}
