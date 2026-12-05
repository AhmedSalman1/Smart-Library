import 'reflect-metadata';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { AUTH_COOKIE_NAME } from '@mini-library/shared/common';
import {
  LibrarianFinesListResponseSchema,
  MemberFineResponseSchema,
  MemberFinesListResponseSchema,
  PayFineResponseSchema,
} from '@mini-library/shared/fines';
import dotenv from 'dotenv';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/common/prisma/index.js';
import { FinesFacade } from '../src/modules/fines/fines.facade.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(currentDir, '..');
const repoRoot = path.resolve(apiRoot, '../..');
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(apiRoot, '.env') });
dotenv.config({ path: path.resolve(repoRoot, '.env') });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must be set to run fines integration tests.');
}

describe('Fines module HTTP & Facade integration (PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let finesFacade: FinesFacade;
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
    process.env.JWT_SECRET = 'fines-e2e-integration-jwt-secret-key-123';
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
    finesFacade = app.get(FinesFacade);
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

  async function seedFixture() {
    const [memberA, memberB, librarian] = await Promise.all([
      prisma.user.create({
        data: {
          fullName: 'Ada Lovelace',
          email: 'ada@example.com',
          passwordHash: 'hashed-password',
          role: 'MEMBER',
        },
      }),
      prisma.user.create({
        data: {
          fullName: 'Alan Turing',
          email: 'alan@example.com',
          passwordHash: 'hashed-password',
          role: 'MEMBER',
        },
      }),
      prisma.user.create({
        data: {
          fullName: 'Grace Hopper',
          email: 'librarian@example.com',
          passwordHash: 'hashed-password',
          role: 'LIBRARIAN',
        },
      }),
    ]);

    const [book1, book2, book3] = await Promise.all([
      prisma.book.create({
        data: {
          title: 'Clean Code',
          author: 'Robert C. Martin',
          isbn: '9780132350884',
          category: 'Software Engineering',
          totalCopies: 3,
          availableCopies: 3,
        },
      }),
      prisma.book.create({
        data: {
          title: 'Designing Data-Intensive Applications',
          author: 'Martin Kleppmann',
          isbn: '9781449373320',
          category: 'Databases',
          totalCopies: 2,
          availableCopies: 2,
        },
      }),
      prisma.book.create({
        data: {
          title: 'Dune',
          author: 'Frank Herbert',
          isbn: '9780441172719',
          category: 'Science Fiction',
          totalCopies: 2,
          availableCopies: 2,
        },
      }),
    ]);

    const borrowedAt = new Date('2026-11-01T10:00:00.000Z');
    const dueAt = new Date('2026-11-15T21:59:59.000Z');
    const returnedAt = new Date('2026-11-18T12:00:00.000Z');

    const [loanA1, loanA2, loanA3, loanB1] = await Promise.all([
      prisma.loan.create({
        data: {
          memberId: memberA.id,
          bookId: book1.id,
          status: 'RETURNED',
          borrowedAt,
          dueAt,
          returnedAt,
          returnedByLibrarianId: librarian.id,
        },
      }),
      prisma.loan.create({
        data: {
          memberId: memberA.id,
          bookId: book2.id,
          status: 'RETURNED',
          borrowedAt,
          dueAt,
          returnedAt,
          returnedByLibrarianId: librarian.id,
        },
      }),
      prisma.loan.create({
        data: {
          memberId: memberA.id,
          bookId: book3.id,
          status: 'RETURNED',
          borrowedAt,
          dueAt,
          returnedAt,
          returnedByLibrarianId: librarian.id,
        },
      }),
      prisma.loan.create({
        data: {
          memberId: memberB.id,
          bookId: book1.id,
          status: 'RETURNED',
          borrowedAt,
          dueAt,
          returnedAt,
          returnedByLibrarianId: librarian.id,
        },
      }),
    ]);

    const fineA1Unpaid = await prisma.fine.create({
      data: {
        loanId: loanA1.id,
        memberId: memberA.id,
        lateDays: 2,
        amountEgp: 10,
        status: 'UNPAID',
        createdAt: new Date('2026-11-18T12:00:00.000Z'),
      },
    });

    const fineA2Unpaid = await prisma.fine.create({
      data: {
        loanId: loanA2.id,
        memberId: memberA.id,
        lateDays: 5,
        amountEgp: 25,
        status: 'UNPAID',
        createdAt: new Date('2026-11-19T12:00:00.000Z'),
      },
    });

    const fineA3Paid = await prisma.fine.create({
      data: {
        loanId: loanA3.id,
        memberId: memberA.id,
        lateDays: 1,
        amountEgp: 5,
        status: 'PAID',
        paidAt: new Date('2026-11-20T14:00:00.000Z'),
        paidByLibrarianId: librarian.id,
        createdAt: new Date('2026-11-20T12:00:00.000Z'),
      },
    });

    const fineB1Unpaid = await prisma.fine.create({
      data: {
        loanId: loanB1.id,
        memberId: memberB.id,
        lateDays: 4,
        amountEgp: 20,
        status: 'UNPAID',
        createdAt: new Date('2026-11-21T12:00:00.000Z'),
      },
    });

    return {
      memberA,
      memberB,
      librarian,
      book1,
      book2,
      book3,
      loanA1,
      loanA2,
      loanA3,
      loanB1,
      fineA1Unpaid,
      fineA2Unpaid,
      fineA3Paid,
      fineB1Unpaid,
    };
  }

  it('enforces authentication (401) and role guards (403) across all fines endpoints', async () => {
    const { memberA, librarian, fineA1Unpaid } = await seedFixture();
    const memberCookie = await createAuthCookie(memberA.id, 'MEMBER');
    const librarianCookie = await createAuthCookie(librarian.id, 'LIBRARIAN');

    // Guest -> 401 UNAUTHENTICATED
    for (const [method, url] of [
      ['GET', '/api/fines/me'],
      ['GET', '/api/fines'],
      ['POST', `/api/fines/${fineA1Unpaid.id}/pay`],
    ] as const) {
      const res = await fetch(`${baseUrl}${url}`, { method });
      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({
        error: { code: 'UNAUTHENTICATED' },
      });
    }

    // Librarian calling Member-only /api/fines/me -> 403 FORBIDDEN_ROLE
    const libMeRes = await fetch(`${baseUrl}/api/fines/me`, {
      headers: { cookie: librarianCookie },
    });
    expect(libMeRes.status).toBe(403);
    await expect(libMeRes.json()).resolves.toEqual({
      error: { code: 'FORBIDDEN_ROLE', params: { requiredRole: 'MEMBER' } },
    });

    // Member calling Librarian-only /api/fines -> 403 FORBIDDEN_ROLE
    const memAllRes = await fetch(`${baseUrl}/api/fines`, {
      headers: { cookie: memberCookie },
    });
    expect(memAllRes.status).toBe(403);
    await expect(memAllRes.json()).resolves.toEqual({
      error: { code: 'FORBIDDEN_ROLE', params: { requiredRole: 'LIBRARIAN' } },
    });

    // Member calling Librarian-only POST /api/fines/:id/pay -> 403 FORBIDDEN_ROLE
    const memPayRes = await fetch(`${baseUrl}/api/fines/${fineA1Unpaid.id}/pay`, {
      method: 'POST',
      headers: { cookie: memberCookie },
    });
    expect(memPayRes.status).toBe(403);
    await expect(memPayRes.json()).resolves.toEqual({
      error: { code: 'FORBIDDEN_ROLE', params: { requiredRole: 'LIBRARIAN' } },
    });
  });

  it('lists member fines at GET /api/fines/me with status filter, pagination, and total unpaid summary', async () => {
    const { memberA, fineA1Unpaid, fineA2Unpaid, fineA3Paid } = await seedFixture();
    const memberCookie = await createAuthCookie(memberA.id, 'MEMBER');

    // Default list (all of memberA's fines, default limit 20, excludes memberB's fines)
    const allRes = await fetch(`${baseUrl}/api/fines/me`, {
      headers: { cookie: memberCookie },
    });
    expect(allRes.status).toBe(200);
    const allBody = MemberFinesListResponseSchema.parse(await allRes.json());

    expect(allBody.meta).toEqual({
      page: 1,
      limit: 20,
      totalItems: 3,
      totalPages: 1,
    });
    expect(allBody.items.map((f) => f.id)).toEqual([
      fineA3Paid.id,
      fineA2Unpaid.id,
      fineA1Unpaid.id,
    ]);
    expect(allBody.summary).toEqual({
      unpaidCount: 2,
      totalUnpaidEgp: 35,
    });

    // Filter by status=PAID still reports unpaid summary across all UNPAID fines
    const paidRes = await fetch(`${baseUrl}/api/fines/me?status=PAID`, {
      headers: { cookie: memberCookie },
    });
    expect(paidRes.status).toBe(200);
    const paidBody = MemberFinesListResponseSchema.parse(await paidRes.json());

    expect(paidBody.items.map((f) => f.id)).toEqual([fineA3Paid.id]);
    expect(paidBody.meta.totalItems).toBe(1);
    expect(paidBody.summary).toEqual({
      unpaidCount: 2,
      totalUnpaidEgp: 35,
    });

    // Pagination page=2&limit=2
    const pagedRes = await fetch(`${baseUrl}/api/fines/me?page=2&limit=2`, {
      headers: { cookie: memberCookie },
    });
    expect(pagedRes.status).toBe(200);
    const pagedBody = MemberFinesListResponseSchema.parse(await pagedRes.json());

    expect(pagedBody.meta).toEqual({
      page: 2,
      limit: 2,
      totalItems: 3,
      totalPages: 2,
    });
    expect(pagedBody.items.map((f) => f.id)).toEqual([fineA1Unpaid.id]);
    expect(pagedBody.summary).toEqual({
      unpaidCount: 2,
      totalUnpaidEgp: 35,
    });
  });

  it('lists all fines for Librarian at GET /api/fines with status and q filters across member & book', async () => {
    const { librarian, fineA1Unpaid, fineA2Unpaid, fineA3Paid, fineB1Unpaid } = await seedFixture();
    const librarianCookie = await createAuthCookie(librarian.id, 'LIBRARIAN');

    // All fines
    const allRes = await fetch(`${baseUrl}/api/fines`, {
      headers: { cookie: librarianCookie },
    });
    expect(allRes.status).toBe(200);
    const allBody = LibrarianFinesListResponseSchema.parse(await allRes.json());

    expect(allBody.meta).toEqual({
      page: 1,
      limit: 20,
      totalItems: 4,
      totalPages: 1,
    });
    expect(allBody.items.map((f) => f.id)).toEqual([
      fineB1Unpaid.id,
      fineA3Paid.id,
      fineA2Unpaid.id,
      fineA1Unpaid.id,
    ]);
    expect(allBody.items[0]?.member.email).toBe('alan@example.com');
    expect(allBody.items[0]?.loan?.id).toBeDefined();
    expect(allBody.items[0]?.book.title).toBe('Clean Code');

    // Search by member name (case-insensitive)
    const memberNameRes = await fetch(`${baseUrl}/api/fines?q=TURING`, {
      headers: { cookie: librarianCookie },
    });
    expect(memberNameRes.status).toBe(200);
    const memberNameBody = LibrarianFinesListResponseSchema.parse(await memberNameRes.json());
    expect(memberNameBody.items.map((f) => f.id)).toEqual([fineB1Unpaid.id]);

    // Search by member email
    const emailRes = await fetch(`${baseUrl}/api/fines?q=ada@example.com&status=UNPAID`, {
      headers: { cookie: librarianCookie },
    });
    expect(emailRes.status).toBe(200);
    const emailBody = LibrarianFinesListResponseSchema.parse(await emailRes.json());
    expect(emailBody.items.map((f) => f.id)).toEqual([fineA2Unpaid.id, fineA1Unpaid.id]);

    // Search by book title
    const bookTitleRes = await fetch(`${baseUrl}/api/fines?q=dune`, {
      headers: { cookie: librarianCookie },
    });
    expect(bookTitleRes.status).toBe(200);
    const bookTitleBody = LibrarianFinesListResponseSchema.parse(await bookTitleRes.json());
    expect(bookTitleBody.items.map((f) => f.id)).toEqual([fineA3Paid.id]);

    // Search by book author
    const bookAuthorRes = await fetch(`${baseUrl}/api/fines?q=kleppmann`, {
      headers: { cookie: librarianCookie },
    });
    expect(bookAuthorRes.status).toBe(200);
    const bookAuthorBody = LibrarianFinesListResponseSchema.parse(await bookAuthorRes.json());
    expect(bookAuthorBody.items.map((f) => f.id)).toEqual([fineA2Unpaid.id]);
  });

  it('settles an UNPAID fine atomically at POST /api/fines/:id/pay and rejects unknown or already-paid fines', async () => {
    const { librarian, fineA1Unpaid } = await seedFixture();
    const librarianCookie = await createAuthCookie(librarian.id, 'LIBRARIAN');

    // Invalid UUID -> 400 VALIDATION_ERROR
    const invalidRes = await fetch(`${baseUrl}/api/fines/not-a-uuid/pay`, {
      method: 'POST',
      headers: { cookie: librarianCookie },
    });
    expect(invalidRes.status).toBe(400);
    await expect(invalidRes.json()).resolves.toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        fieldErrors: {
          id: [{ code: 'VALIDATION_UUID_INVALID' }],
        },
      },
    });

    // Unknown UUID -> 404 FINE_NOT_FOUND
    const missingId = '019501a0-0000-7000-8000-000000000999';
    const notFoundRes = await fetch(`${baseUrl}/api/fines/${missingId}/pay`, {
      method: 'POST',
      headers: { cookie: librarianCookie },
    });
    expect(notFoundRes.status).toBe(404);
    await expect(notFoundRes.json()).resolves.toEqual({
      error: { code: 'FINE_NOT_FOUND' },
    });

    // First settlement -> 200 OK with PAID status, paidAt, paidByLibrarianId
    const payRes = await fetch(`${baseUrl}/api/fines/${fineA1Unpaid.id}/pay`, {
      method: 'POST',
      headers: { cookie: librarianCookie },
    });
    expect(payRes.status).toBe(200);
    const payBody = PayFineResponseSchema.parse(await payRes.json());

    expect(payBody.fine.id).toBe(fineA1Unpaid.id);
    expect(payBody.fine.status).toBe('PAID');
    expect(payBody.fine.paidAt).not.toBeNull();
    expect(payBody.fine.paidByLibrarianId).toBe(librarian.id);
    expect(payBody.fine.member.email).toBe('ada@example.com');
    expect(payBody.fine.book.title).toBe('Clean Code');

    // Second settlement -> 409 FINE_ALREADY_PAID
    const doublePayRes = await fetch(`${baseUrl}/api/fines/${fineA1Unpaid.id}/pay`, {
      method: 'POST',
      headers: { cookie: librarianCookie },
    });
    expect(doublePayRes.status).toBe(409);
    await expect(doublePayRes.json()).resolves.toEqual({
      error: { code: 'FINE_ALREADY_PAID' },
    });
  });

  it('supports hasUnpaidFines and transactional recordFine via FinesFacade', async () => {
    const member = await prisma.user.create({
      data: {
        fullName: 'Katherine Johnson',
        email: 'katherine@example.com',
        passwordHash: 'hashed-password',
        role: 'MEMBER',
      },
    });
    const librarian = await prisma.user.create({
      data: {
        fullName: 'Margaret Hamilton',
        email: 'margaret@example.com',
        passwordHash: 'hashed-password',
        role: 'LIBRARIAN',
      },
    });
    const book = await prisma.book.create({
      data: {
        title: 'The Pragmatic Programmer',
        author: 'David Thomas & Andrew Hunt',
        isbn: '9780135957059',
        category: 'Software Engineering',
        totalCopies: 2,
        availableCopies: 2,
      },
    });
    const loan = await prisma.loan.create({
      data: {
        memberId: member.id,
        bookId: book.id,
        status: 'RETURNED',
        borrowedAt: new Date('2026-11-01T10:00:00.000Z'),
        dueAt: new Date('2026-11-15T21:59:59.000Z'),
        returnedAt: new Date('2026-11-18T12:00:00.000Z'),
        returnedByLibrarianId: librarian.id,
      },
    });

    // Initially no unpaid fines
    await expect(finesFacade.hasUnpaidFines(member.id)).resolves.toBe(false);

    // Record fine inside a transaction
    const createdFine = await prisma.$transaction(async (tx) => {
      const fine = await finesFacade.recordFine(
        {
          loanId: loan.id,
          memberId: member.id,
          lateDays: 3,
        },
        tx,
      );
      await expect(finesFacade.hasUnpaidFines(member.id, tx)).resolves.toBe(true);
      return fine;
    });

    const parsed = MemberFineResponseSchema.parse(createdFine);
    expect(parsed.loanId).toBe(loan.id);
    expect(parsed.lateDays).toBe(3);
    expect(parsed.amountEgp).toBe(15);
    expect(parsed.status).toBe('UNPAID');
    expect(parsed.paidAt).toBeNull();
    expect(parsed.paidByLibrarianId).toBeNull();
    expect(parsed.book).toEqual({
      id: book.id,
      title: 'The Pragmatic Programmer',
      author: 'David Thomas & Andrew Hunt',
    });

    await expect(finesFacade.hasUnpaidFines(member.id)).resolves.toBe(true);
  });
});
