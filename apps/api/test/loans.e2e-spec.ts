import 'reflect-metadata';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import {
  AUTH_COOKIE_NAME,
  FINE_PER_DAY_EGP,
  MAX_CONCURRENT_LOANS,
} from '@mini-library/shared/common';
import {
  BorrowBookResponseSchema,
  LibrarianLoansListResponseSchema,
  MemberLoansListResponseSchema,
  ReturnBookResponseSchema,
} from '@mini-library/shared/loans';
import dotenv from 'dotenv';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/common/prisma/index.js';
import { calculateLateDays } from '../src/common/time/cairo-time.js';
import { computeLoanDueDate } from '../src/modules/loans/domain/loan-rules.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(currentDir, '..');
const repoRoot = path.resolve(apiRoot, '../..');
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(apiRoot, '.env') });
dotenv.config({ path: path.resolve(repoRoot, '.env') });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must be set to run loans integration tests.');
}

describe('Loans module HTTP & concurrency integration (PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;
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

  async function createAuthCookie(userId: string, role: 'MEMBER' | 'LIBRARIAN'): Promise<string> {
    const token = await jwtService.signAsync({ sub: userId, role });
    return `${AUTH_COOKIE_NAME}=${token}`;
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
    process.env.JWT_SECRET = 'loans-e2e-integration-jwt-secret-key-123';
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
    jwtService = app.get(JwtService);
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

  async function seedUsers() {
    const [memberA, memberB, librarian] = await Promise.all([
      prisma.user.create({
        data: {
          fullName: 'Ada Lovelace',
          email: 'ada@example.com',
          passwordHash: 'hash',
          role: 'MEMBER',
        },
      }),
      prisma.user.create({
        data: {
          fullName: 'Grace Hopper',
          email: 'grace@example.com',
          passwordHash: 'hash',
          role: 'MEMBER',
        },
      }),
      prisma.user.create({
        data: {
          fullName: 'Head Librarian',
          email: 'librarian@example.com',
          passwordHash: 'hash',
          role: 'LIBRARIAN',
        },
      }),
    ]);

    return {
      memberA,
      memberB,
      librarian,
      memberACookie: await createAuthCookie(memberA.id, 'MEMBER'),
      memberBCookie: await createAuthCookie(memberB.id, 'MEMBER'),
      librarianCookie: await createAuthCookie(librarian.id, 'LIBRARIAN'),
    };
  }

  async function seedBooks() {
    return Promise.all([
      prisma.book.create({
        data: {
          title: 'Clean Code',
          author: 'Robert C. Martin',
          category: 'Software Engineering',
          totalCopies: 2,
          availableCopies: 2,
        },
      }),
      prisma.book.create({
        data: {
          title: 'Designing Data-Intensive Applications',
          author: 'Martin Kleppmann',
          category: 'Distributed Systems',
          totalCopies: 1,
          availableCopies: 1,
        },
      }),
      prisma.book.create({
        data: {
          title: 'The Pragmatic Programmer',
          author: 'David Thomas',
          category: 'Software Engineering',
          totalCopies: 3,
          availableCopies: 3,
        },
      }),
      prisma.book.create({
        data: {
          title: 'Domain-Driven Design',
          author: 'Eric Evans',
          category: 'Architecture',
          totalCopies: 2,
          availableCopies: 2,
        },
      }),
      prisma.book.create({
        data: {
          title: 'Refactoring',
          author: 'Martin Fowler',
          category: 'Software Engineering',
          totalCopies: 1,
          availableCopies: 0,
        },
      }),
    ]);
  }

  describe('Role enforcement', () => {
    it('rejects unauthenticated and wrong-role requests across all loan endpoints', async () => {
      const { memberACookie, librarianCookie } = await seedUsers();
      const [book1] = await seedBooks();
      const dummyId = '01950000-0000-7000-8000-000000000999';

      const unauthRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ bookId: book1.id }),
      });
      expect(unauthRes.status).toBe(401);

      const librarianBorrowRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: librarianCookie,
        },
        body: JSON.stringify({ bookId: book1.id }),
      });
      expect(librarianBorrowRes.status).toBe(403);
      expect(await librarianBorrowRes.json()).toEqual({
        error: { code: 'FORBIDDEN_ROLE', params: { requiredRole: 'MEMBER' } },
      });

      const librarianListMyRes = await fetch(`${baseUrl}/api/loans/me`, {
        headers: { cookie: librarianCookie },
      });
      expect(librarianListMyRes.status).toBe(403);
      expect(await librarianListMyRes.json()).toEqual({
        error: { code: 'FORBIDDEN_ROLE', params: { requiredRole: 'MEMBER' } },
      });

      const memberListAllRes = await fetch(`${baseUrl}/api/loans`, {
        headers: { cookie: memberACookie },
      });
      expect(memberListAllRes.status).toBe(403);
      expect(await memberListAllRes.json()).toEqual({
        error: { code: 'FORBIDDEN_ROLE', params: { requiredRole: 'LIBRARIAN' } },
      });

      const memberReturnRes = await fetch(`${baseUrl}/api/loans/${dummyId}/return`, {
        method: 'POST',
        headers: { cookie: memberACookie },
      });
      expect(memberReturnRes.status).toBe(403);
      expect(await memberReturnRes.json()).toEqual({
        error: { code: 'FORBIDDEN_ROLE', params: { requiredRole: 'LIBRARIAN' } },
      });
    });
  });

  describe('POST /api/loans (borrow)', () => {
    it('borrows a book atomically, decrements availableCopies, and sets 14-day Cairo dueAt', async () => {
      const { memberACookie } = await seedUsers();
      const [book1] = await seedBooks();

      const res = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: memberACookie,
        },
        body: JSON.stringify({ bookId: book1.id }),
      });

      expect(res.status).toBe(201);
      const body = BorrowBookResponseSchema.parse(await res.json());

      expect(body.loan.status).toBe('ACTIVE');
      expect(body.loan.book.id).toBe(book1.id);
      expect(body.loan.isOverdue).toBe(false);
      expect(body.loan.liveLateDays).toBe(0);
      expect(body.loan.liveAccruedFineEgp).toBe(0);
      expect(body.loan.returnedAt).toBeNull();
      expect(body.loan.returnedByLibrarianId).toBeNull();

      const expectedDueAt = computeLoanDueDate(new Date(body.loan.borrowedAt));
      expect(body.loan.dueAt).toBe(expectedDueAt.toISOString());

      const updatedBook = await prisma.book.findUniqueOrThrow({ where: { id: book1.id } });
      expect(updatedBook.availableCopies).toBe(1);
    });

    it('enforces BOOK_NOT_FOUND, BOOK_OUT_OF_STOCK, DUPLICATE_ACTIVE_LOAN, LOAN_LIMIT_REACHED, OVERDUE_LOANS_BLOCKED, and UNPAID_FINES_BLOCKED', async () => {
      const { memberA, memberACookie, librarian } = await seedUsers();
      const [book1, book2, book3, book4, outOfStockBook] = await seedBooks();

      // 1. BOOK_NOT_FOUND
      const notFoundRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: '01950000-0000-7000-8000-000000000999' }),
      });
      expect(notFoundRes.status).toBe(404);
      expect(await notFoundRes.json()).toEqual({ error: { code: 'BOOK_NOT_FOUND' } });

      // 2. BOOK_OUT_OF_STOCK
      const outOfStockRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: outOfStockBook.id }),
      });
      expect(outOfStockRes.status).toBe(409);
      expect(await outOfStockRes.json()).toEqual({ error: { code: 'BOOK_OUT_OF_STOCK' } });

      // 3. Borrow book1, then DUPLICATE_ACTIVE_LOAN
      const firstBorrow = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: book1.id }),
      });
      expect(firstBorrow.status).toBe(201);

      const duplicateRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: book1.id }),
      });
      expect(duplicateRes.status).toBe(409);
      expect(await duplicateRes.json()).toEqual({ error: { code: 'DUPLICATE_ACTIVE_LOAN' } });

      // 4. Borrow book2 & book3 -> 3 active loans, then 4th triggers LOAN_LIMIT_REACHED
      expect(
        (
          await fetch(`${baseUrl}/api/loans`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', cookie: memberACookie },
            body: JSON.stringify({ bookId: book2.id }),
          })
        ).status,
      ).toBe(201);
      expect(
        (
          await fetch(`${baseUrl}/api/loans`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', cookie: memberACookie },
            body: JSON.stringify({ bookId: book3.id }),
          })
        ).status,
      ).toBe(201);

      const limitRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: book4.id }),
      });
      expect(limitRes.status).toBe(409);
      expect(await limitRes.json()).toEqual({
        error: { code: 'LOAN_LIMIT_REACHED', params: { max: MAX_CONCURRENT_LOANS } },
      });

      // 5. OVERDUE_LOANS_BLOCKED (clear 2 loans and make remaining loan overdue)
      await prisma.loan.deleteMany({
        where: { memberId: memberA.id, bookId: { in: [book2.id, book3.id] } },
      });
      await prisma.loan.updateMany({
        where: { memberId: memberA.id, bookId: book1.id },
        data: { dueAt: new Date(Date.now() - 48 * 60 * 60 * 1000) },
      });

      const overdueBlockedRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: book4.id }),
      });
      expect(overdueBlockedRes.status).toBe(409);
      expect(await overdueBlockedRes.json()).toEqual({
        error: { code: 'OVERDUE_LOANS_BLOCKED' },
      });

      // 6. UNPAID_FINES_BLOCKED
      const overdueLoan = await prisma.loan.findFirstOrThrow({
        where: { memberId: memberA.id, bookId: book1.id },
      });
      await prisma.loan.update({
        where: { id: overdueLoan.id },
        data: {
          status: 'RETURNED',
          returnedAt: new Date(),
          returnedByLibrarianId: librarian.id,
        },
      });
      await prisma.fine.create({
        data: {
          loanId: overdueLoan.id,
          memberId: memberA.id,
          lateDays: 2,
          amountEgp: 10,
          status: 'UNPAID',
        },
      });

      const unpaidFineBlockedRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: book4.id }),
      });
      expect(unpaidFineBlockedRes.status).toBe(409);
      expect(await unpaidFineBlockedRes.json()).toEqual({
        error: { code: 'UNPAID_FINES_BLOCKED' },
      });
    });
  });

  describe('Concurrency races (PostgreSQL ACID & row locks)', () => {
    it('allows at most one member to borrow the last available copy concurrently', async () => {
      const { memberACookie, memberBCookie } = await seedUsers();
      const [, singleCopyBook] = await seedBooks(); // availableCopies: 1

      const [resA, resB] = await Promise.all([
        fetch(`${baseUrl}/api/loans`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie: memberACookie },
          body: JSON.stringify({ bookId: singleCopyBook.id }),
        }),
        fetch(`${baseUrl}/api/loans`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie: memberBCookie },
          body: JSON.stringify({ bookId: singleCopyBook.id }),
        }),
      ]);

      const statuses = [resA.status, resB.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const failedRes = resA.status === 409 ? resA : resB;
      expect(await failedRes.json()).toEqual({ error: { code: 'BOOK_OUT_OF_STOCK' } });

      const bookAfter = await prisma.book.findUniqueOrThrow({ where: { id: singleCopyBook.id } });
      expect(bookAfter.availableCopies).toBe(0);

      const loanCount = await prisma.loan.count({ where: { bookId: singleCopyBook.id } });
      expect(loanCount).toBe(1);
    });

    it('prevents a single member from exceeding 3 active loans under concurrent borrow requests', async () => {
      const { memberA, memberACookie } = await seedUsers();
      const books = await Promise.all(
        [1, 2, 3, 4, 5].map((index) =>
          prisma.book.create({
            data: {
              title: `Concurrent Book ${index}`,
              author: 'Author',
              category: 'Tech',
              totalCopies: 2,
              availableCopies: 2,
            },
          }),
        ),
      );

      const responses = await Promise.all(
        books.map((book) =>
          fetch(`${baseUrl}/api/loans`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', cookie: memberACookie },
            body: JSON.stringify({ bookId: book.id }),
          }),
        ),
      );

      const createdCount = responses.filter((res) => res.status === 201).length;
      const conflictResponses = responses.filter((res) => res.status === 409);

      expect(createdCount).toBe(MAX_CONCURRENT_LOANS);
      expect(conflictResponses).toHaveLength(2);

      for (const conflictRes of conflictResponses) {
        expect(await conflictRes.json()).toEqual({
          error: { code: 'LOAN_LIMIT_REACHED', params: { max: MAX_CONCURRENT_LOANS } },
        });
      }

      const activeLoansInDb = await prisma.loan.count({
        where: { memberId: memberA.id, status: 'ACTIVE' },
      });
      expect(activeLoansInDb).toBe(MAX_CONCURRENT_LOANS);
    });
  });

  describe('POST /api/loans/:id/return & re-borrowing lifecycle', () => {
    it('handles on-time return, double-return rejection, and missing loan ID', async () => {
      const { memberACookie, librarian, librarianCookie } = await seedUsers();
      const [book1] = await seedBooks();

      const borrowRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: book1.id }),
      });
      const { loan } = BorrowBookResponseSchema.parse(await borrowRes.json());

      // On-time return
      const returnRes = await fetch(`${baseUrl}/api/loans/${loan.id}/return`, {
        method: 'POST',
        headers: { cookie: librarianCookie },
      });
      expect(returnRes.status).toBe(200);
      const returnBody = ReturnBookResponseSchema.parse(await returnRes.json());

      expect(returnBody.fine).toBeNull();
      expect(returnBody.loan.status).toBe('RETURNED');
      expect(returnBody.loan.returnedByLibrarianId).toBe(librarian.id);
      expect(returnBody.loan.returnedAt).not.toBeNull();
      expect(returnBody.loan.fine).toBeNull();

      const bookAfter = await prisma.book.findUniqueOrThrow({ where: { id: book1.id } });
      expect(bookAfter.availableCopies).toBe(2);

      // Double return -> 409 LOAN_ALREADY_RETURNED
      const doubleReturnRes = await fetch(`${baseUrl}/api/loans/${loan.id}/return`, {
        method: 'POST',
        headers: { cookie: librarianCookie },
      });
      expect(doubleReturnRes.status).toBe(409);
      expect(await doubleReturnRes.json()).toEqual({
        error: { code: 'LOAN_ALREADY_RETURNED' },
      });

      // Missing ID -> 404 LOAN_NOT_FOUND
      const missingRes = await fetch(
        `${baseUrl}/api/loans/01950000-0000-7000-8000-000000000999/return`,
        {
          method: 'POST',
          headers: { cookie: librarianCookie },
        },
      );
      expect(missingRes.status).toBe(404);
      expect(await missingRes.json()).toEqual({ error: { code: 'LOAN_NOT_FOUND' } });
    });

    it('creates an UNPAID fine on overdue return, blocks re-borrow until settled, then allows re-borrowing', async () => {
      const { memberA, memberACookie, librarianCookie } = await seedUsers();
      const [book1] = await seedBooks();

      // Create an overdue active loan directly (due 3 days ago)
      const dueAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      const borrowedAt = new Date(dueAt.getTime() - 14 * 24 * 60 * 60 * 1000);
      await prisma.book.update({
        where: { id: book1.id },
        data: { availableCopies: 1 },
      });
      const overdueLoan = await prisma.loan.create({
        data: {
          memberId: memberA.id,
          bookId: book1.id,
          status: 'ACTIVE',
          borrowedAt,
          dueAt,
        },
      });

      // Return overdue loan -> creates UNPAID fine
      const returnRes = await fetch(`${baseUrl}/api/loans/${overdueLoan.id}/return`, {
        method: 'POST',
        headers: { cookie: librarianCookie },
      });
      expect(returnRes.status).toBe(200);
      const returnBody = ReturnBookResponseSchema.parse(await returnRes.json());

      const expectedLateDays = calculateLateDays(
        dueAt,
        new Date(returnBody.loan.returnedAt as string),
      );
      expect(returnBody.fine).not.toBeNull();
      expect(returnBody.fine?.lateDays).toBe(expectedLateDays);
      expect(returnBody.fine?.amountEgp).toBe(expectedLateDays * FINE_PER_DAY_EGP);
      expect(returnBody.fine?.status).toBe('UNPAID');
      expect(returnBody.loan.fine).toEqual({
        id: returnBody.fine?.id,
        lateDays: expectedLateDays,
        amountEgp: expectedLateDays * FINE_PER_DAY_EGP,
        status: 'UNPAID',
      });

      // Re-borrowing blocked by UNPAID fine
      const blockedBorrow = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: book1.id }),
      });
      expect(blockedBorrow.status).toBe(409);
      expect(await blockedBorrow.json()).toEqual({ error: { code: 'UNPAID_FINES_BLOCKED' } });

      // Librarian settles the fine
      const payRes = await fetch(`${baseUrl}/api/fines/${returnBody.fine?.id}/pay`, {
        method: 'POST',
        headers: { cookie: librarianCookie },
      });
      expect(payRes.status).toBe(200);

      // Member can now re-borrow the same book
      const reborrowRes = await fetch(`${baseUrl}/api/loans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: memberACookie },
        body: JSON.stringify({ bookId: book1.id }),
      });
      expect(reborrowRes.status).toBe(201);
      const reborrowBody = BorrowBookResponseSchema.parse(await reborrowRes.json());
      expect(reborrowBody.loan.book.id).toBe(book1.id);
      expect(reborrowBody.loan.status).toBe('ACTIVE');
    });
  });

  describe('GET /api/loans/me & GET /api/loans', () => {
    it('lists member loans with dynamic overdue fields and summary counts', async () => {
      const { memberA, memberB, memberACookie, librarian } = await seedUsers();
      const [book1, book2, book3] = await seedBooks();

      const now = Date.now();
      await prisma.loan.createMany({
        data: [
          {
            memberId: memberA.id,
            bookId: book1.id,
            status: 'ACTIVE',
            borrowedAt: new Date(now - 20 * 24 * 60 * 60 * 1000),
            dueAt: new Date(now - 2 * 24 * 60 * 60 * 1000), // overdue
          },
          {
            memberId: memberA.id,
            bookId: book2.id,
            status: 'ACTIVE',
            borrowedAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
            dueAt: new Date(now + 13 * 24 * 60 * 60 * 1000), // on-time
          },
          {
            memberId: memberA.id,
            bookId: book3.id,
            status: 'RETURNED',
            borrowedAt: new Date(now - 10 * 24 * 60 * 60 * 1000),
            dueAt: new Date(now + 4 * 24 * 60 * 60 * 1000),
            returnedAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
            returnedByLibrarianId: librarian.id,
          },
          {
            memberId: memberB.id,
            bookId: book3.id,
            status: 'ACTIVE',
            borrowedAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
            dueAt: new Date(now + 13 * 24 * 60 * 60 * 1000),
          },
        ],
      });

      const res = await fetch(`${baseUrl}/api/loans/me?status=ACTIVE`, {
        headers: { cookie: memberACookie },
      });
      expect(res.status).toBe(200);
      const body = MemberLoansListResponseSchema.parse(await res.json());

      expect(body.items).toHaveLength(2);
      expect(body.meta).toEqual({ page: 1, limit: 20, totalItems: 2, totalPages: 1 });
      expect(body.summary).toEqual({
        activeCount: 2,
        maxConcurrentLoans: MAX_CONCURRENT_LOANS,
        overdueCount: 1,
      });

      const overdueItem = body.items.find((item) => item.book.id === book1.id);
      const onTimeItem = body.items.find((item) => item.book.id === book2.id);
      expect(overdueItem?.isOverdue).toBe(true);
      expect(overdueItem?.liveLateDays).toBeGreaterThanOrEqual(2);
      expect(overdueItem?.liveAccruedFineEgp).toBe(
        (overdueItem?.liveLateDays ?? 0) * FINE_PER_DAY_EGP,
      );
      expect(onTimeItem?.isOverdue).toBe(false);
      expect(onTimeItem?.liveLateDays).toBe(0);
      expect(onTimeItem?.liveAccruedFineEgp).toBe(0);
    });

    it('lists all loans for librarians with status, overdueOnly, and case-insensitive q filters', async () => {
      const { memberA, memberB, librarian, librarianCookie } = await seedUsers();
      const [book1, book2, book3] = await seedBooks();

      const now = Date.now();
      await prisma.loan.createMany({
        data: [
          {
            memberId: memberA.id,
            bookId: book1.id, // Clean Code / Ada Lovelace
            status: 'ACTIVE',
            borrowedAt: new Date(now - 20 * 24 * 60 * 60 * 1000),
            dueAt: new Date(now - 2 * 24 * 60 * 60 * 1000), // overdue
          },
          {
            memberId: memberB.id,
            bookId: book2.id, // Designing Data-Intensive Applications / Grace Hopper
            status: 'ACTIVE',
            borrowedAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
            dueAt: new Date(now + 13 * 24 * 60 * 60 * 1000), // on-time
          },
          {
            memberId: memberB.id,
            bookId: book3.id, // The Pragmatic Programmer / Grace Hopper
            status: 'RETURNED',
            borrowedAt: new Date(now - 10 * 24 * 60 * 60 * 1000),
            dueAt: new Date(now + 4 * 24 * 60 * 60 * 1000),
            returnedAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
            returnedByLibrarianId: librarian.id,
          },
        ],
      });

      // overdueOnly=true
      const overdueRes = await fetch(`${baseUrl}/api/loans?overdueOnly=true`, {
        headers: { cookie: librarianCookie },
      });
      expect(overdueRes.status).toBe(200);
      const overdueBody = LibrarianLoansListResponseSchema.parse(await overdueRes.json());
      expect(overdueBody.items).toHaveLength(1);
      expect(overdueBody.items[0]?.member.email).toBe('ada@example.com');
      expect(overdueBody.items[0]?.isOverdue).toBe(true);

      // status=RETURNED
      const returnedRes = await fetch(`${baseUrl}/api/loans?status=RETURNED`, {
        headers: { cookie: librarianCookie },
      });
      expect(returnedRes.status).toBe(200);
      const returnedBody = LibrarianLoansListResponseSchema.parse(await returnedRes.json());
      expect(returnedBody.items).toHaveLength(1);
      expect(returnedBody.items[0]?.book.title).toBe('The Pragmatic Programmer');

      // q search by author (case-insensitive)
      const searchRes = await fetch(`${baseUrl}/api/loans?q=kleppmann`, {
        headers: { cookie: librarianCookie },
      });
      expect(searchRes.status).toBe(200);
      const searchBody = LibrarianLoansListResponseSchema.parse(await searchRes.json());
      expect(searchBody.items).toHaveLength(1);
      expect(searchBody.items[0]?.member.fullName).toBe('Grace Hopper');
    });
  });
});
