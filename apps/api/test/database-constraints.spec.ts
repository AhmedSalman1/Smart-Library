import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import argon2 from 'argon2';
import dotenv from 'dotenv';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../prisma/seed.js';
import { FineStatus, LoanStatus, PrismaClient, UserRole } from '../src/generated/prisma/client.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(currentDir, '..');
const repoRoot = path.resolve(apiRoot, '../..');
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(apiRoot, '.env') });
dotenv.config({ path: path.resolve(repoRoot, '.env') });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must be set to run database constraint verification tests.');
}

const UUID_V7_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let prisma: PrismaClient | undefined;

function getPrisma(): PrismaClient {
  if (!prisma) {
    throw new Error('PrismaClient was not initialized.');
  }
  return prisma;
}

async function resetDatabase(): Promise<void> {
  const client = getPrisma();
  await client.fine.deleteMany();
  await client.loan.deleteMany();
  await client.book.deleteMany();
  await client.user.deleteMany();
}

describe('PostgreSQL 17 schema constraints & seed idempotency', () => {
  beforeAll(() => {
    const prismaCliPath = require.resolve('prisma/build/index.js');
    execFileSync(process.execPath, [prismaCliPath, 'migrate', 'deploy'], {
      cwd: apiRoot,
      env: {
        ...process.env,
        DATABASE_URL: testDatabaseUrl,
      },
      stdio: 'pipe',
    });

    const adapter = new PrismaPg({ connectionString: testDatabaseUrl });
    prisma = new PrismaClient({ adapter });
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    if (prisma) {
      await resetDatabase();
      await prisma.$disconnect();
    }
  });

  it('generates UUIDv7 primary keys and enforces unique user emails', async () => {
    const db = getPrisma();
    const user = await db.user.create({
      data: {
        fullName: 'Sara Member',
        email: 'sara@example.com',
        passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummy$hash',
        role: UserRole.MEMBER,
      },
    });

    expect(user.id).toMatch(UUID_V7_REGEX);

    await expect(
      db.user.create({
        data: {
          fullName: 'Duplicate Sara',
          email: 'sara@example.com',
          passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummy$hash',
          role: UserRole.MEMBER,
        },
      }),
    ).rejects.toThrow();
  });

  it('enforces books copy count CHECK constraints', async () => {
    const db = getPrisma();
    const validZeroBook = await db.book.create({
      data: {
        title: 'Out of Stock Book',
        author: 'Author A',
        isbn: '978-0000000001',
        category: 'Science',
        totalCopies: 0,
        availableCopies: 0,
      },
    });
    expect(validZeroBook.id).toMatch(UUID_V7_REGEX);

    await expect(
      db.book.create({
        data: {
          title: 'Negative Total',
          author: 'Author B',
          category: 'Science',
          totalCopies: -1,
          availableCopies: 0,
        },
      }),
    ).rejects.toThrow();

    await expect(
      db.book.create({
        data: {
          title: 'Negative Available',
          author: 'Author C',
          category: 'Science',
          totalCopies: 2,
          availableCopies: -1,
        },
      }),
    ).rejects.toThrow();

    await expect(
      db.book.create({
        data: {
          title: 'Over-Returned Book',
          author: 'Author D',
          category: 'Science',
          totalCopies: 2,
          availableCopies: 3,
        },
      }),
    ).rejects.toThrow();
  });

  it('enforces loans partial unique index for ACTIVE loans and allows re-borrowing after RETURNED', async () => {
    const db = getPrisma();
    const member = await db.user.create({
      data: {
        fullName: 'Omar Member',
        email: 'omar@example.com',
        passwordHash: 'hash',
        role: UserRole.MEMBER,
      },
    });
    const librarian = await db.user.create({
      data: {
        fullName: 'Laila Librarian',
        email: 'laila@example.com',
        passwordHash: 'hash',
        role: UserRole.LIBRARIAN,
      },
    });
    const book = await db.book.create({
      data: {
        title: 'Clean Code',
        author: 'Robert C. Martin',
        category: 'Technology',
        totalCopies: 2,
        availableCopies: 2,
      },
    });

    const dueAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const firstLoan = await db.loan.create({
      data: {
        memberId: member.id,
        bookId: book.id,
        status: LoanStatus.ACTIVE,
        dueAt,
      },
    });

    // Duplicate ACTIVE loan for the same (member_id, book_id) must be rejected
    await expect(
      db.loan.create({
        data: {
          memberId: member.id,
          bookId: book.id,
          status: LoanStatus.ACTIVE,
          dueAt,
        },
      }),
    ).rejects.toThrow();

    // Closing the first loan allows re-borrowing the same book
    await db.loan.update({
      where: { id: firstLoan.id },
      data: {
        status: LoanStatus.RETURNED,
        returnedAt: new Date(),
        returnedByLibrarianId: librarian.id,
      },
    });

    const reborrowedLoan = await db.loan.create({
      data: {
        memberId: member.id,
        bookId: book.id,
        status: LoanStatus.ACTIVE,
        dueAt,
      },
    });
    expect(reborrowedLoan.status).toBe(LoanStatus.ACTIVE);
  });

  it('enforces loans return audit consistency CHECK constraint', async () => {
    const db = getPrisma();
    const member = await db.user.create({
      data: {
        fullName: 'Nour Member',
        email: 'nour@example.com',
        passwordHash: 'hash',
        role: UserRole.MEMBER,
      },
    });
    const librarian = await db.user.create({
      data: {
        fullName: 'Tariq Librarian',
        email: 'tariq@example.com',
        passwordHash: 'hash',
        role: UserRole.LIBRARIAN,
      },
    });
    const book = await db.book.create({
      data: {
        title: 'Dune',
        author: 'Frank Herbert',
        category: 'Fiction',
        totalCopies: 1,
        availableCopies: 1,
      },
    });

    const dueAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    // ACTIVE loan with returnedAt must fail
    await expect(
      db.loan.create({
        data: {
          memberId: member.id,
          bookId: book.id,
          status: LoanStatus.ACTIVE,
          dueAt,
          returnedAt: new Date(),
        },
      }),
    ).rejects.toThrow();

    // RETURNED loan missing returnedByLibrarianId must fail
    await expect(
      db.loan.create({
        data: {
          memberId: member.id,
          bookId: book.id,
          status: LoanStatus.RETURNED,
          dueAt,
          returnedAt: new Date(),
          returnedByLibrarianId: null,
        },
      }),
    ).rejects.toThrow();

    // RETURNED loan missing returnedAt must fail
    await expect(
      db.loan.create({
        data: {
          memberId: member.id,
          bookId: book.id,
          status: LoanStatus.RETURNED,
          dueAt,
          returnedAt: null,
          returnedByLibrarianId: librarian.id,
        },
      }),
    ).rejects.toThrow();
  });

  it('enforces fines calculation, uniqueness per loan, and payment audit CHECK constraints', async () => {
    const db = getPrisma();
    const member = await db.user.create({
      data: {
        fullName: 'Youssef Member',
        email: 'youssef@example.com',
        passwordHash: 'hash',
        role: UserRole.MEMBER,
      },
    });
    const librarian = await db.user.create({
      data: {
        fullName: 'Mona Librarian',
        email: 'mona@example.com',
        passwordHash: 'hash',
        role: UserRole.LIBRARIAN,
      },
    });
    const book = await db.book.create({
      data: {
        title: '1984',
        author: 'George Orwell',
        category: 'Fiction',
        totalCopies: 1,
        availableCopies: 1,
      },
    });

    const dueAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const loan = await db.loan.create({
      data: {
        memberId: member.id,
        bookId: book.id,
        status: LoanStatus.RETURNED,
        dueAt,
        returnedAt: new Date(),
        returnedByLibrarianId: librarian.id,
      },
    });

    // Zero late days must fail
    await expect(
      db.fine.create({
        data: {
          loanId: loan.id,
          memberId: member.id,
          lateDays: 0,
          amountEgp: 0,
          status: FineStatus.UNPAID,
        },
      }),
    ).rejects.toThrow();

    // Mismatched amount_egp != late_days * 5 must fail
    await expect(
      db.fine.create({
        data: {
          loanId: loan.id,
          memberId: member.id,
          lateDays: 3,
          amountEgp: 10,
          status: FineStatus.UNPAID,
        },
      }),
    ).rejects.toThrow();

    // UNPAID fine with paidAt populated must fail
    await expect(
      db.fine.create({
        data: {
          loanId: loan.id,
          memberId: member.id,
          lateDays: 3,
          amountEgp: 15,
          status: FineStatus.UNPAID,
          paidAt: new Date(),
        },
      }),
    ).rejects.toThrow();

    // PAID fine missing paidByLibrarianId must fail
    await expect(
      db.fine.create({
        data: {
          loanId: loan.id,
          memberId: member.id,
          lateDays: 3,
          amountEgp: 15,
          status: FineStatus.PAID,
          paidAt: new Date(),
          paidByLibrarianId: null,
        },
      }),
    ).rejects.toThrow();

    // Valid UNPAID fine succeeds
    const fine = await db.fine.create({
      data: {
        loanId: loan.id,
        memberId: member.id,
        lateDays: 3,
        amountEgp: 15,
        status: FineStatus.UNPAID,
      },
    });

    // Duplicate fine for the same loanId must fail
    await expect(
      db.fine.create({
        data: {
          loanId: loan.id,
          memberId: member.id,
          lateDays: 3,
          amountEgp: 15,
          status: FineStatus.UNPAID,
        },
      }),
    ).rejects.toThrow();

    // Valid transition to PAID with audit fields succeeds
    const paidFine = await db.fine.update({
      where: { id: fine.id },
      data: {
        status: FineStatus.PAID,
        paidAt: new Date(),
        paidByLibrarianId: librarian.id,
      },
    });
    expect(paidFine.status).toBe(FineStatus.PAID);
    expect(paidFine.paidAt).not.toBeNull();
    expect(paidFine.paidByLibrarianId).toBe(librarian.id);
  });

  it('runs seedDatabase idempotently with argon2id password hashing', async () => {
    const db = getPrisma();
    const first = await seedDatabase(db);
    const second = await seedDatabase(db);

    expect(first.librarianEmail).toBe(second.librarianEmail);

    const librarians = await db.user.findMany({
      where: { role: UserRole.LIBRARIAN },
    });
    expect(librarians).toHaveLength(1);

    const librarian = librarians[0];
    expect(librarian).toBeDefined();
    expect(librarian!.passwordHash.startsWith('$argon2id$')).toBe(true);

    const expectedPassword = process.env.SEED_LIBRARIAN_PASSWORD ?? 'ChangeMe123!';
    await expect(argon2.verify(librarian!.passwordHash, expectedPassword)).resolves.toBe(true);

    const bookCount = await db.book.count();
    expect(bookCount).toBe(first.bookCount);
  });
});
