import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '../..');
const rootEnvPath = path.resolve(repoRoot, '.env');

if (fs.existsSync(rootEnvPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(rootEnvPath);
}

const MS_PER_DAY = 86_400_000;

export const SEED_LIBRARIAN = {
  fullName: (process.env.SEED_LIBRARIAN_FULL_NAME ?? 'Library Admin').trim(),
  email: (process.env.SEED_LIBRARIAN_EMAIL ?? 'librarian@minilibrary.local').trim().toLowerCase(),
  password: process.env.SEED_LIBRARIAN_PASSWORD ?? 'ChangeMe123!',
} as const;

let poolInstance: Pool | null = null;
let migrationsApplied = false;

export function getTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL must be set to run E2E database helpers.');
  }
  return url;
}

function getPool(): Pool {
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: getTestDatabaseUrl(),
    });
  }
  return poolInstance;
}

export async function closeDbPool(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}

function runPnpmInApi(args: string[], extraEnv?: Record<string, string>): void {
  const command = process.platform === 'win32' ? 'cmd.exe' : 'pnpm';
  const commandArgs =
    process.platform === 'win32'
      ? ['/d', '/s', '/c', 'pnpm', '--filter', '@mini-library/api', ...args]
      : ['--filter', '@mini-library/api', ...args];

  execFileSync(command, commandArgs, {
    cwd: repoRoot,
    env: {
      ...process.env,
      ...extraEnv,
      DATABASE_URL: getTestDatabaseUrl(),
    },
    stdio: 'pipe',
  });
}

export function ensureTestDatabaseMigrated(): void {
  if (migrationsApplied) {
    return;
  }
  runPnpmInApi(['prisma:migrate:deploy']);
  migrationsApplied = true;
}

/**
 * Truncates all domain tables in TEST_DATABASE_URL and re-runs apps/api/prisma/seed.ts
 * so every spec starts from the exact seeded Librarian + 12 sample books state.
 */
export async function resetAndSeedDatabase(): Promise<void> {
  ensureTestDatabaseMigrated();
  const pool = getPool();
  await pool.query('TRUNCATE TABLE "fines", "loans", "books", "users" RESTART IDENTITY CASCADE');
  runPnpmInApi(['exec', 'tsx', 'prisma/seed.ts'], { SEED_BOOK_COUNT: '12' });
}

/**
 * Computes a UTC timestamp whose Africa/Cairo calendar date is exactly `daysAgo`
 * calendar days before today's Africa/Cairo calendar date (anchored at 12:00 UTC,
 * which is always 14:00 or 15:00 Africa/Cairo).
 */
function getCairoPastDateUtc(daysAgo: number): Date {
  const cairoToday = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const [yearStr, monthStr, dayStr] = cairoToday.split('-');
  const todayNoonUtc = Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr), 12, 0, 0, 0);
  return new Date(todayNoonUtc - daysAgo * MS_PER_DAY);
}

export interface CreateOverdueActiveLoanInput {
  memberEmail: string;
  bookTitle: string;
  lateDays: number;
}

export interface CreatedOverdueLoan {
  loanId: string;
  bookId: string;
  memberId: string;
  dueAt: Date;
}

/**
 * Inserts an ACTIVE overdue loan directly into TEST_DATABASE_URL and decrements
 * the book's available_copies atomically, enabling deterministic overdue-return
 * and fine-settlement testing in Playwright.
 */
export async function createOverdueActiveLoan(
  input: CreateOverdueActiveLoanInput,
): Promise<CreatedOverdueLoan> {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userRes = await client.query<{ id: string }>(
      'SELECT id FROM "users" WHERE email = $1 LIMIT 1',
      [input.memberEmail.trim().toLowerCase()],
    );
    const member = userRes.rows[0];
    if (!member) {
      throw new Error(`Member with email "${input.memberEmail}" not found in test database.`);
    }

    const bookRes = await client.query<{ id: string; available_copies: number }>(
      'SELECT id, available_copies FROM "books" WHERE title = $1 LIMIT 1 FOR UPDATE',
      [input.bookTitle],
    );
    const book = bookRes.rows[0];
    if (!book) {
      throw new Error(`Book with title "${input.bookTitle}" not found in test database.`);
    }
    if (book.available_copies < 1) {
      throw new Error(`Book "${input.bookTitle}" has no available copies to create a loan.`);
    }

    const dueAt = getCairoPastDateUtc(input.lateDays);
    const borrowedAt = new Date(dueAt.getTime() - 14 * MS_PER_DAY);
    const loanId = crypto.randomUUID();

    await client.query(
      'UPDATE "books" SET available_copies = available_copies - 1, updated_at = NOW() WHERE id = $1',
      [book.id],
    );

    await client.query(
      `INSERT INTO "loans" (id, member_id, book_id, status, borrowed_at, due_at, created_at, updated_at)
       VALUES ($1, $2, $3, 'ACTIVE', $4, $5, $4, NOW())`,
      [loanId, member.id, book.id, borrowedAt.toISOString(), dueAt.toISOString()],
    );

    await client.query('COMMIT');

    return {
      loanId,
      bookId: book.id,
      memberId: member.id,
      dueAt,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
