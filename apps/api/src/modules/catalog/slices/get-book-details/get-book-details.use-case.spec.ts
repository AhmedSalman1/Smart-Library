import { HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../../common/errors/index.js';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { GetBookDetailsUseCase } from './get-book-details.use-case.js';

describe('GetBookDetailsUseCase', () => {
  const bookId = '019501a0-0000-7000-8000-000000000101';

  it('returns book details with createdAt serialized as ISO-8601 UTC', async () => {
    const createdAt = new Date('2026-12-04T15:30:00.000Z');
    const findUnique = vi.fn().mockResolvedValue({
      id: bookId,
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      isbn: '9781449373320',
      category: 'Databases',
      totalCopies: 4,
      availableCopies: 3,
      createdAt,
    });

    const useCase = new GetBookDetailsUseCase({
      book: { findUnique },
    } as unknown as PrismaService);

    const result = await useCase.execute(bookId);

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: bookId },
      select: {
        id: true,
        title: true,
        author: true,
        isbn: true,
        category: true,
        totalCopies: true,
        availableCopies: true,
        createdAt: true,
      },
    });
    expect(result).toEqual({
      book: {
        id: bookId,
        title: 'Designing Data-Intensive Applications',
        author: 'Martin Kleppmann',
        isbn: '9781449373320',
        category: 'Databases',
        totalCopies: 4,
        availableCopies: 3,
        createdAt: '2026-12-04T15:30:00.000Z',
      },
    });
  });

  it('throws 404 BOOK_NOT_FOUND when book does not exist', async () => {
    const useCase = new GetBookDetailsUseCase({
      book: { findUnique: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService);

    try {
      await useCase.execute(bookId);
      expect.unreachable('Expected BOOK_NOT_FOUND');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('BOOK_NOT_FOUND');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });
});
