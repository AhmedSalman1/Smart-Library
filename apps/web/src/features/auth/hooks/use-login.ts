'use client';

import type { LoginInput, UserResponse } from '@mini-library/shared/auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { login } from '../api/auth-api';
import { authKeys } from './auth-keys';

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation<UserResponse, Error, LoginInput>({
    mutationFn: login,
    onSuccess: (data) => {
      queryClient.setQueryData(authKeys.me, data.user);
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== authKeys.all[0],
      });
    },
  });
}
