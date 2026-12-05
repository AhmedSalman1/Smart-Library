import 'reflect-metadata';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpStatus, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  BookDetailsResponseSchema,
  CategoriesResponseSchema,
  PaginatedBooksResponseSchema,
} from '@mini-library/shared/catalog';
import dotenv from 'dotenv';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { DomainException } from '../src/common/errors/index.js';
import { PrismaService } from '../src/common/prisma/index.js';
import { CatalogFacade } from '../src/modules/catalog/catalog.facade.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(currentDir, '..');
const repoRoot = path.resolve(apiRoot, '../..');
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(apiRoot, '.env') });
dotenv.config({ path: path.resolve(repoRoot, '.env') });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must be set to run catalog integration tests.');
}

describe('Catalog module HTTP & Facade integration (PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let catalogFacade: CatalogFacade;
  let baseUrl: string;

  const originalEnv = {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
  };

  async function resetDatabase(): Promise<void> {
    await prisma.fine.deleteMany();
    await prisma.loan.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();
  }

  beforeAll(async () => {
    const prismaCliPath = require.resolve('prisma/build/index.js');
    execFileSync(process.execPath, [prismaCliPath, 'migrate', 'deploy'], {
      cwd: apiRoot,
      env: {
        ...process.env,
        DATABASE_URL: testDatabaseUrl,
      },
      stdio: 'pipe',
    });

    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.JWT_SECRET = 'catalog-e2e-integration-jwt-secret-key-12';
    process.env.COOKIE_SECURE = 'false';
    process.env.CORS_ORIGIN = 'http://localhost:3000';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);

    const address = app.getHttpServer().address();
    const port = typeof address === 'object' && address !== null ? address.port : 0;
    baseUrl = `http://127.0.0.1:${port}`;
    prisma = app.get(PrismaService);
    catalogFacade = app.get(CatalogFacade);
  }, 30_000);

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    if (prisma) {
      await resetDatabase();
    }
    await app?.close();

    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  async function seedBooks() {
    return Promise.all([
      prisma.book.create({
        data: {
          title: 'Clean Code',
          author: 'Robert C. Martin',
          isbn: '9780132350884',
          category: 'Software Engineering',
          totalCopies: 3,
          availableCopies: 2,
        },
      }),
      prisma.book.create({
        data: {
          title: 'Designing Data-Intensive Applications',
          author: 'Martin Kleppmann',
          isbn: '9781449373320',
          category: 'Databases',
          totalCopies: 2,
          availableCopies: 0,
        },
      }),
      prisma.book.create({
        data: {
          title: 'The Pragmatic Programmer',
          author: 'David Thomas & Andrew Hunt',
          isbn: '9780135957059',
          category: 'Software Engineering',
          totalCopies: 4,
          availableCopies: 4,
        },
      }),
      prisma.book.create({
        data: {
          title: 'Dune',
          author: 'Frank Herbert',
          isbn: null,
          category: 'Science Fiction',
          totalCopies: 1,
          availableCopies: 1,
        },
      }),
    ]);
  }

  it('lists books publicly with default pagination (limit 12) and custom page/limit metadata', async () => {
    await seedBooks();

    const defaultRes = await fetch(`${baseUrl}/api/books`);
    expect(defaultRes.status).toBe(200);
    const defaultBody = PaginatedBooksResponseSchema.parse(await defaultRes.json());

    expect(defaultBody.meta).toEqual({
      page: 1,
      limit: 12,
      totalItems: 4,
      totalPages: 1,
    });
    expect(defaultBody.items.map((book) => book.title)).toEqual([
      'Clean Code',
      'Designing Data-Intensive Applications',
      'Dune',
      'The Pragmatic Programmer',
    ]);

    const pagedRes = await fetch(`${baseUrl}/api/books?page=2&limit=2`);
    expect(pagedRes.status).toBe(200);
    const pagedBody = PaginatedBooksResponseSchema.parse(await pagedRes.json());

    expect(pagedBody.meta).toEqual({
      page: 2,
      limit: 2,
      totalItems: 4,
      totalPages: 2,
    });
    expect(pagedBody.items.map((book) => book.title)).toEqual([
      'Dune',
      'The Pragmatic Programmer',
    ]);
  });

  it('supports case-insensitive search across title and author, exact category, and availableOnly filters', async () => {
    await seedBooks();

    // Case-insensitive title search
    const titleSearchRes = await fetch(`${baseUrl}/api/books?q=CLEAN`);
    expect(titleSearchRes.status).toBe(200);
    const titleSearch = PaginatedBooksResponseSchema.parse(await titleSearchRes.json());
    expect(titleSearch.items.map((b) => b.title)).toEqual(['Clean Code']);

    // Case-insensitive author search
    const authorSearchRes = await fetch(`${baseUrl}/api/books?q=kleppmann`);
    expect(authorSearchRes.status).toBe(200);
    const authorSearch = PaginatedBooksResponseSchema.parse(await authorSearchRes.json());
    expect(authorSearch.items.map((b) => b.title)).toEqual([
      'Designing Data-Intensive Applications',
    ]);

    // Exact category filter
    const categoryRes = await fetch(
      `${baseUrl}/api/books?category=${encodeURIComponent('Software Engineering')}`,
    );
    expect(categoryRes.status).toBe(200);
    const categoryBody = PaginatedBooksResponseSchema.parse(await categoryRes.json());
    expect(categoryBody.items.map((b) => b.title)).toEqual([
      'Clean Code',
      'The Pragmatic Programmer',
    ]);

    // availableOnly=true excludes 0-copy books
    const availableRes = await fetch(`${baseUrl}/api/books?availableOnly=true`);
    expect(availableRes.status).toBe(200);
    const availableBody = PaginatedBooksResponseSchema.parse(await availableRes.json());
    expect(availableBody.items.map((b) => b.title)).toEqual([
      'Clean Code',
      'Dune',
      'The Pragmatic Programmer',
    ]);

    // Combined filter yielding empty result
    const emptyRes = await fetch(`${baseUrl}/api/books?category=Databases&availableOnly=true`);
    expect(emptyRes.status).toBe(200);
    const emptyBody = PaginatedBooksResponseSchema.parse(await emptyRes.json());
    expect(emptyBody).toEqual({
      items: [],
      meta: {
        page: 1,
        limit: 12,
        totalItems: 0,
        totalPages: 0,
      },
    });
  });

  it('returns 400 VALIDATION_ERROR when pagination limit exceeds 50', async () => {
    const res = await fetch(`${baseUrl}/api/books?limit=51`);
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        fieldErrors: {
          limit: [{ code: 'VALIDATION_MAX_LENGTH', params: { max: 50 } }],
        },
      },
    });
  });

  it('lists distinct sorted categories publicly at /api/books/categories', async () => {
    await seedBooks();

    const res = await fetch(`${baseUrl}/api/books/categories`);
    expect(res.status).toBe(200);
    const body = CategoriesResponseSchema.parse(await res.json());

    expect(body).toEqual({
      categories: ['Databases', 'Science Fiction', 'Software Engineering'],
    });
  });

  it('returns book details by UUID, 400 on invalid UUID, and 404 BOOK_NOT_FOUND on unknown UUID', async () => {
    const [cleanCode] = await seedBooks();

    const okRes = await fetch(`${baseUrl}/api/books/${cleanCode.id}`);
    expect(okRes.status).toBe(200);
    const okBody = BookDetailsResponseSchema.parse(await okRes.json());
    expect(okBody.book).toEqual({
      id: cleanCode.id,
      title: 'Clean Code',
      author: 'Robert C. Martin',
      isbn: '9780132350884',
      category: 'Software Engineering',
      totalCopies: 3,
      availableCopies: 2,
      createdAt: cleanCode.createdAt.toISOString(),
    });

    const invalidRes = await fetch(`${baseUrl}/api/books/not-a-uuid`);
    expect(invalidRes.status).toBe(400);
    await expect(invalidRes.json()).resolves.toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        fieldErrors: {
          id: [{ code: 'VALIDATION_UUID_INVALID' }],
        },
      },
    });

    const missingId = '019501a0-0000-7000-8000-000000000999';
    const notFoundRes = await fetch(`${baseUrl}/api/books/${missingId}`);
    expect(notFoundRes.status).toBe(404);
    await expect(notFoundRes.json()).resolves.toEqual({
      error: { code: 'BOOK_NOT_FOUND' },
    });
  });

  it('enforces atomic decrement/increment via CatalogFacade inside Prisma transactions', async () => {
    const book = await prisma.book.create({
      data: {
        title: 'Domain-Driven Design',
        author: 'Eric Evans',
        isbn: '9780321125217',
        category: 'Software Engineering',
        totalCopies: 1,
        availableCopies: 1,
      },
    });

    // Decrement inside a transaction
    await prisma.$transaction(async (tx) => {
      await catalogFacade.decrementAvailableCopies(book.id, tx);
    });

    const afterDecrement = await prisma.book.findUniqueOrThrow({ where: { id: book.id } });
    expect(afterDecrement.availableCopies).toBe(0);

    // Second decrement must throw 409 BOOK_OUT_OF_STOCK
    try {
      await prisma.$transaction(async (tx) => {
        await catalogFacade.decrementAvailableCopies(book.id, tx);
      });
      expect.unreachable('Expected BOOK_OUT_OF_STOCK');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('BOOK_OUT_OF_STOCK');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.CONFLICT);
    }

    // Unknown book must throw 404 BOOK_NOT_FOUND
    try {
      await catalogFacade.decrementAvailableCopies('019501a0-0000-7000-8000-000000000999');
      expect.unreachable('Expected BOOK_NOT_FOUND');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('BOOK_NOT_FOUND');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }

    // Increment inside a transaction restores availableCopies
    await prisma.$transaction(async (tx) => {
      await catalogFacade.incrementAvailableCopies(book.id, tx);
    });

    const afterIncrement = await prisma.book.findUniqueOrThrow({ where: { id: book.id } });
    expect(afterIncrement.availableCopies).toBe(1);
  });
});
