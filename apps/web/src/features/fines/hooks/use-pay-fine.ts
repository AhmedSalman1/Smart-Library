'use client';

import type { PayFineResponse } from '@mini-library/shared/fines';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { payFine } from '../api/fines-api';

import { fineKeys } from './fine-keys';

export function usePayFine() {
  const queryClient = useQueryClient();

  return useMutation<PayFineResponse, unknown, string>({
    mutationFn: payFine,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: fineKeys.all });
    },
  });
}
