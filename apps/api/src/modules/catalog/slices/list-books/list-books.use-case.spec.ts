import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { ListBooksUseCase } from './list-books.use-case.js';

describe('ListBooksUseCase', () => {
  it('lists books with pagination metadata and no optional filters', async () => {
    const books = [
      {
        id: '019501a0-0000-7000-8000-000000000101',
        title: 'Clean Code',
        author: 'Robert C. Martin',
        isbn: '9780132350884',
        category: 'Software Engineering',
        totalCopies: 3,
        availableCopies: 2,
      },
    ];
    const findMany = vi.fn().mockResolvedValue(books);
    const count = vi.fn().mockResolvedValue(15);

    const useCase = new ListBooksUseCase({
      book: { findMany, count },
    } as unknown as PrismaService);

    const result = await useCase.execute({
      page: 2,
      limit: 12,
    });

    expect(findMany).toHaveBeenCalledWith({
      where: {},
      select: {
        id: true,
        title: true,
        author: true,
        isbn: true,
        category: true,
        totalCopies: true,
        availableCopies: true,
      },
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
      skip: 12,
      take: 12,
    });
    expect(count).toHaveBeenCalledWith({ where: {} });
    expect(result).toEqual({
      items: books,
      meta: {
        page: 2,
        limit: 12,
        totalItems: 15,
        totalPages: 2,
      },
    });
  });

  it('builds case-insensitive search, exact category, and availableOnly filters', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);

    const useCase = new ListBooksUseCase({
      book: { findMany, count },
    } as unknown as PrismaService);

    const result = await useCase.execute({
      q: 'pragmatic',
      category: 'Software Engineering',
      availableOnly: true,
      page: 1,
      limit: 10,
    });

    const expectedWhere = {
      OR: [
        { title: { contains: 'pragmatic', mode: 'insensitive' } },
        { author: { contains: 'pragmatic', mode: 'insensitive' } },
      ],
      category: 'Software Engineering',
      availableCopies: { gte: 1 },
    };

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
        skip: 0,
        take: 10,
      }),
    );
    expect(count).toHaveBeenCalledWith({ where: expectedWhere });
    expect(result).toEqual({
      items: [],
      meta: {
        page: 1,
        limit: 10,
        totalItems: 0,
        totalPages: 0,
      },
    });
  });

  it('does not restrict availableCopies when availableOnly is false', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);

    const useCase = new ListBooksUseCase({
      book: { findMany, count },
    } as unknown as PrismaService);

    await useCase.execute({
      availableOnly: false,
      page: 1,
      limit: 12,
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
      }),
    );
  });
});
