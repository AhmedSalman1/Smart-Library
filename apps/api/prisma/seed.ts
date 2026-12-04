import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import argon2 from 'argon2';
import dotenv from 'dotenv';
import { PrismaClient, UserRole } from '../src/generated/prisma/client.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, '../.env') });
dotenv.config({ path: path.resolve(currentDir, '../../../.env') });

interface SeedBook {
  title: string;
  author: string;
  isbn: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
}

const SAMPLE_BOOKS: readonly SeedBook[] = [
  {
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    isbn: '978-0134494166',
    category: 'Technology',
    totalCopies: 4,
    availableCopies: 4,
  },
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '978-1449373320',
    category: 'Technology',
    totalCopies: 3,
    availableCopies: 3,
  },
  {
    title: 'The Pragmatic Programmer',
    author: 'David Thomas & Andrew Hunt',
    isbn: '978-0135957059',
    category: 'Technology',
    totalCopies: 5,
    availableCopies: 5,
  },
  {
    title: 'Palace Walk',
    author: 'Naguib Mahfouz',
    isbn: '978-0385264655',
    category: 'Literature',
    totalCopies: 3,
    availableCopies: 3,
  },
  {
    title: 'The Days',
    author: 'Taha Hussein',
    isbn: '978-9774246357',
    category: 'Literature',
    totalCopies: 2,
    availableCopies: 2,
  },
  {
    title: 'Dune',
    author: 'Frank Herbert',
    isbn: '978-0441172719',
    category: 'Fiction',
    totalCopies: 4,
    availableCopies: 4,
  },
  {
    title: '1984',
    author: 'George Orwell',
    isbn: '978-0451524935',
    category: 'Fiction',
    totalCopies: 3,
    availableCopies: 3,
  },
  {
    title: 'A Brief History of Time',
    author: 'Stephen Hawking',
    isbn: '978-0553380163',
    category: 'Science',
    totalCopies: 2,
    availableCopies: 2,
  },
  {
    title: 'Cosmos',
    author: 'Carl Sagan',
    isbn: '978-0345539434',
    category: 'Science',
    totalCopies: 2,
    availableCopies: 2,
  },
  {
    title: 'Sapiens: A Brief History of Humankind',
    author: 'Yuval Noah Harari',
    isbn: '978-0062316097',
    category: 'History',
    totalCopies: 3,
    availableCopies: 3,
  },
  {
    title: 'Meditations',
    author: 'Marcus Aurelius',
    isbn: '978-0812968255',
    category: 'Philosophy',
    totalCopies: 2,
    availableCopies: 2,
  },
  {
    title: 'The Art of Computer Programming, Vol. 1',
    author: 'Donald E. Knuth',
    isbn: '978-0201896831',
    category: 'Technology',
    totalCopies: 0,
    availableCopies: 0,
  },
];

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required to run the seed script.');
  }
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export interface SeedResult {
  librarianEmail: string;
  bookCount: number;
}

export async function seedDatabase(prisma: PrismaClient): Promise<SeedResult> {
  const librarianFullName = (process.env.SEED_LIBRARIAN_FULL_NAME ?? 'Library Admin').trim();
  const librarianEmail = (process.env.SEED_LIBRARIAN_EMAIL ?? 'librarian@minilibrary.local')
    .trim()
    .toLowerCase();
  const librarianPassword = process.env.SEED_LIBRARIAN_PASSWORD ?? 'ChangeMe123!';

  const existingLibrarian = await prisma.user.findUnique({
    where: { email: librarianEmail },
  });

  if (!existingLibrarian) {
    const passwordHash = await argon2.hash(librarianPassword, {
      type: argon2.argon2id,
    });

    await prisma.user.create({
      data: {
        fullName: librarianFullName,
        email: librarianEmail,
        passwordHash,
        role: UserRole.LIBRARIAN,
      },
    });
  } else if (existingLibrarian.role !== UserRole.LIBRARIAN) {
    await prisma.user.update({
      where: { id: existingLibrarian.id },
      data: { role: UserRole.LIBRARIAN, fullName: librarianFullName },
    });
  }

  for (const book of SAMPLE_BOOKS) {
    await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: {},
      create: book,
    });
  }

  return {
    librarianEmail,
    bookCount: SAMPLE_BOOKS.length,
  };
}

async function main(): Promise<void> {
  const prisma = createPrismaClient();

  try {
    const result = await seedDatabase(prisma);
    console.log(
      `Seed complete: librarian (${result.librarianEmail}) and ${result.bookCount} catalog books ensured.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

const isEntrypoint =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  await main();
}
