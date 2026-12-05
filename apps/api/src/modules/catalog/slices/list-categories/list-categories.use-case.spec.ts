import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { ListCategoriesUseCase } from './list-categories.use-case.js';

describe('ListCategoriesUseCase', () => {
  it('returns distinct sorted non-empty categories', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValue([
        { category: '   ' },
        { category: 'Databases' },
        { category: 'Fiction' },
        { category: 'Software Engineering' },
      ]);

    const useCase = new ListCategoriesUseCase({
      book: { findMany },
    } as unknown as PrismaService);

    const result = await useCase.execute();

    expect(findMany).toHaveBeenCalledWith({
      where: {
        category: {
          not: '',
        },
      },
      distinct: ['category'],
      select: {
        category: true,
      },
      orderBy: {
        category: 'asc',
      },
    });
    expect(result).toEqual({
      categories: ['Databases', 'Fiction', 'Software Engineering'],
    });
  });

  it('returns an empty list when no books exist', async () => {
    const useCase = new ListCategoriesUseCase({
      book: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as PrismaService);

    await expect(useCase.execute()).resolves.toEqual({ categories: [] });
  });
});
