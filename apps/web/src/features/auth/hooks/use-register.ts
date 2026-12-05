'use client';

import type { RegisterMemberInput, UserResponse } from '@mini-library/shared/auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { registerMember } from '../api/auth-api';
import { authKeys } from './auth-keys';

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation<UserResponse, Error, RegisterMemberInput>({
    mutationFn: registerMember,
    onSuccess: (data) => {
      queryClient.setQueryData(authKeys.me, data.user);
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== authKeys.all[0],
      });
    },
  });
}
