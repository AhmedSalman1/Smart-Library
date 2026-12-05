'use client';

import type { BorrowBookInput, BorrowBookResponse } from '@mini-library/shared/loans';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { catalogKeys } from '@/features/catalog';

import { borrowBook } from '../api/loans-api';

import { loanKeys } from './loan-keys';

export function useBorrowBook() {
  const queryClient = useQueryClient();

  return useMutation<BorrowBookResponse, unknown, BorrowBookInput>({
    mutationFn: borrowBook,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
        queryClient.invalidateQueries({ queryKey: loanKeys.all }),
      ]);
    },
  });
}
