'use client';

import type { ReturnBookResponse } from '@mini-library/shared/loans';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { catalogKeys } from '@/features/catalog';
import { fineKeys } from '@/features/fines';

import { returnBook } from '../api/loans-api';

import { loanKeys } from './loan-keys';

export function useReturnBook() {
  const queryClient = useQueryClient();

  return useMutation<ReturnBookResponse, unknown, string>({
    mutationFn: returnBook,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: loanKeys.all }),
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
        queryClient.invalidateQueries({ queryKey: fineKeys.all }),
      ]);
    },
  });
}
