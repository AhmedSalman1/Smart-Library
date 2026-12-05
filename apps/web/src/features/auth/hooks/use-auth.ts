'use client';

import type { User } from '@mini-library/shared/auth';
import { useQuery } from '@tanstack/react-query';

import { getCurrentUser } from '../api/auth-api';
import { authKeys } from './auth-keys';

export interface UseAuthResult {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isMember: boolean;
  isLibrarian: boolean;
}

export function useAuth(): UseAuthResult {
  const query = useQuery({
    queryKey: authKeys.me,
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 60_000,
  });

  const user = query.data ?? null;

  return {
    user,
    isLoading: query.isPending,
    isAuthenticated: user !== null,
    isMember: user?.role === 'MEMBER',
    isLibrarian: user?.role === 'LIBRARIAN',
  };
}
