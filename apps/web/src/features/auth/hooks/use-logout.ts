'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { logout } from '../api/auth-api';
import { authKeys } from './auth-keys';

const USER_SCOPED_QUERY_ROOTS = new Set<unknown>(['loans', 'fines']);

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, void>({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(authKeys.me, null);
      queryClient.removeQueries({
        predicate: (query) => USER_SCOPED_QUERY_ROOTS.has(query.queryKey[0]),
      });
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== authKeys.all[0],
      });
    },
  });
}
