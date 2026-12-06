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

const CORE_SAMPLE_BOOKS: readonly SeedBook[] = [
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

type CatalogSeedEntry = readonly [
  title: string,
  author: string,
  category: string,
  totalCopies: number,
];

const ADDITIONAL_CATALOG_ENTRIES: readonly CatalogSeedEntry[] = [
  // Technology (22)
  ['Clean Code', 'Robert C. Martin', 'Technology', 5],
  ['Refactoring', 'Martin Fowler', 'Technology', 4],
  ['Domain-Driven Design', 'Eric Evans', 'Technology', 3],
  ['Design Patterns', 'Erich Gamma et al.', 'Technology', 4],
  [
    'Structure and Interpretation of Computer Programs',
    'Harold Abelson & Gerald Jay Sussman',
    'Technology',
    2,
  ],
  ['Introduction to Algorithms', 'Thomas H. Cormen et al.', 'Technology', 4],
  ['Code Complete', 'Steve McConnell', 'Technology', 3],
  ['Working Effectively with Legacy Code', 'Michael Feathers', 'Technology', 3],
  ['System Design Interview', 'Alex Xu', 'Technology', 5],
  ['Database Internals', 'Alex Petrov', 'Technology', 2],
  ['Operating Systems: Three Easy Pieces', 'Remzi H. Arpaci-Dusseau', 'Technology', 3],
  ['Computer Networking: A Top-Down Approach', 'James Kurose & Keith Ross', 'Technology', 4],
  ['Compilers: Principles, Techniques, and Tools', 'Alfred V. Aho et al.', 'Technology', 2],
  ['You Dont Know JS Yet: Get Started', 'Kyle Simpson', 'Technology', 4],
  ['Effective TypeScript', 'Dan Vanderkam', 'Technology', 4],
  ['The Mythical Man-Month', 'Frederick P. Brooks Jr.', 'Technology', 3],
  ['Site Reliability Engineering', 'Betsy Beyer et al.', 'Technology', 3],
  ['Building Microservices', 'Sam Newman', 'Technology', 3],
  ['Release It!', 'Michael T. Nygard', 'Technology', 2],
  ['Staff Engineer', 'Will Larson', 'Technology', 3],
  ['Accelerate', 'Nicole Forsgren, Jez Humble & Gene Kim', 'Technology', 4],
  ['The Phoenix Project', 'Gene Kim, Kevin Behr & George Spafford', 'Technology', 0],

  // Literature (18)
  ['Palace of Desire', 'Naguib Mahfouz', 'Literature', 3],
  ['Sugar Street', 'Naguib Mahfouz', 'Literature', 3],
  ['Midaq Alley', 'Naguib Mahfouz', 'Literature', 4],
  ['Children of Gebelawi', 'Naguib Mahfouz', 'Literature', 2],
  ['Season of Migration to the North', 'Tayeb Salih', 'Literature', 3],
  ['Men in the Sun', 'Ghassan Kanafani', 'Literature', 3],
  ['The Yacoubian Building', 'Alaa Al Aswany', 'Literature', 4],
  ['Crime and Punishment', 'Fyodor Dostoevsky', 'Literature', 4],
  ['The Brothers Karamazov', 'Fyodor Dostoevsky', 'Literature', 3],
  ['War and Peace', 'Leo Tolstoy', 'Literature', 2],
  ['Anna Karenina', 'Leo Tolstoy', 'Literature', 3],
  ['Pride and Prejudice', 'Jane Austen', 'Literature', 5],
  ['Jane Eyre', 'Charlotte Bronte', 'Literature', 3],
  ['Moby-Dick', 'Herman Melville', 'Literature', 2],
  ['The Great Gatsby', 'F. Scott Fitzgerald', 'Literature', 5],
  ['One Hundred Years of Solitude', 'Gabriel Garcia Marquez', 'Literature', 4],
  ['Les Miserables', 'Victor Hugo', 'Literature', 3],
  ['The Odyssey', 'Homer', 'Literature', 0],

  // Fiction (20)
  ['Brave New World', 'Aldous Huxley', 'Fiction', 4],
  ['Fahrenheit 451', 'Ray Bradbury', 'Fiction', 4],
  ['Foundation', 'Isaac Asimov', 'Fiction', 3],
  ['The Left Hand of Darkness', 'Ursula K. Le Guin', 'Fiction', 3],
  ['Neuromancer', 'William Gibson', 'Fiction', 3],
  ['Snow Crash', 'Neal Stephenson', 'Fiction', 2],
  ['The Three-Body Problem', 'Cixin Liu', 'Fiction', 5],
  ['Project Hail Mary', 'Andy Weir', 'Fiction', 4],
  ['The Martian', 'Andy Weir', 'Fiction', 4],
  ['Enders Game', 'Orson Scott Card', 'Fiction', 3],
  ['The Hobbit', 'J. R. R. Tolkien', 'Fiction', 5],
  ['The Fellowship of the Ring', 'J. R. R. Tolkien', 'Fiction', 4],
  ['The Name of the Wind', 'Patrick Rothfuss', 'Fiction', 3],
  ['The Way of Kings', 'Brandon Sanderson', 'Fiction', 3],
  ['A Wizard of Earthsea', 'Ursula K. Le Guin', 'Fiction', 2],
  ['The Kite Runner', 'Khaled Hosseini', 'Fiction', 4],
  ['A Thousand Splendid Suns', 'Khaled Hosseini', 'Fiction', 4],
  ['The Shadow of the Wind', 'Carlos Ruiz Zafon', 'Fiction', 3],
  ['The Alchemist', 'Paulo Coelho', 'Fiction', 5],
  ['Piranesi', 'Susanna Clarke', 'Fiction', 0],

  // Science (16)
  ['The Selfish Gene', 'Richard Dawkins', 'Science', 3],
  ['On the Origin of Species', 'Charles Darwin', 'Science', 2],
  ['The Structure of Scientific Revolutions', 'Thomas S. Kuhn', 'Science', 3],
  ['The Gene: An Intimate History', 'Siddhartha Mukherjee', 'Science', 3],
  ['The Emperor of All Maladies', 'Siddhartha Mukherjee', 'Science', 2],
  ['Astrophysics for People in a Hurry', 'Neil deGrasse Tyson', 'Science', 4],
  ['The Elegant Universe', 'Brian Greene', 'Science', 3],
  ['Six Easy Pieces', 'Richard P. Feynman', 'Science', 4],
  ['QED: The Strange Theory of Light and Matter', 'Richard P. Feynman', 'Science', 2],
  ['The Double Helix', 'James D. Watson', 'Science', 2],
  ['Silent Spring', 'Rachel Carson', 'Science', 3],
  ['The Sixth Extinction', 'Elizabeth Kolbert', 'Science', 3],
  ['Entangled Life', 'Merlin Sheldrake', 'Science', 3],
  ['An Immense World', 'Ed Yong', 'Science', 3],
  ['The Disappearing Spoon', 'Sam Kean', 'Science', 2],
  ['A Short History of Nearly Everything', 'Bill Bryson', 'Science', 4],

  // History (15)
  ['Guns, Germs, and Steel', 'Jared Diamond', 'History', 3],
  ['The Silk Roads', 'Peter Frankopan', 'History', 4],
  ['SPQR: A History of Ancient Rome', 'Mary Beard', 'History', 3],
  ['The Rise and Fall of Ancient Egypt', 'Toby Wilkinson', 'History', 4],
  ['Destiny Disrupted', 'Tamim Ansary', 'History', 3],
  ['The Muqaddimah', 'Ibn Khaldun', 'History', 3],
  ['The House of Wisdom', 'Jonathan Lyons', 'History', 3],
  ['Lost Islamic History', 'Firas Alkhateeb', 'History', 4],
  ['The Guns of August', 'Barbara W. Tuchman', 'History', 2],
  ['Postwar: A History of Europe Since 1945', 'Tony Judt', 'History', 2],
  ['The Warmth of Other Suns', 'Isabel Wilkerson', 'History', 3],
  ['1491: New Revelations of the Americas Before Columbus', 'Charles C. Mann', 'History', 3],
  ['Team of Rivals', 'Doris Kearns Goodwin', 'History', 2],
  ['The Wright Brothers', 'David McCullough', 'History', 3],
  ['The Lessons of History', 'Will & Ariel Durant', 'History', 0],

  // Philosophy (11)
  ['The Republic', 'Plato', 'Philosophy', 3],
  ['Nicomachean Ethics', 'Aristotle', 'Philosophy', 3],
  ['Letters from a Stoic', 'Seneca', 'Philosophy', 4],
  ['Discourses and Selected Writings', 'Epictetus', 'Philosophy', 3],
  ['Critique of Pure Reason', 'Immanuel Kant', 'Philosophy', 2],
  ['Beyond Good and Evil', 'Friedrich Nietzsche', 'Philosophy', 3],
  ['The Myth of Sisyphus', 'Albert Camus', 'Philosophy', 3],
  ['The Ethics of Ambiguity', 'Simone de Beauvoir', 'Philosophy', 2],
  ['The Incoherence of the Philosophers', 'Al-Ghazali', 'Philosophy', 2],
  ['Hayy ibn Yaqzan', 'Ibn Tufail', 'Philosophy', 2],
  ['Justice: Whats the Right Thing to Do?', 'Michael J. Sandel', 'Philosophy', 4],

  // Biography (10)
  ['Steve Jobs', 'Walter Isaacson', 'Biography', 4],
  ['Einstein: His Life and Universe', 'Walter Isaacson', 'Biography', 3],
  ['Leonardo da Vinci', 'Walter Isaacson', 'Biography', 3],
  ['Long Walk to Freedom', 'Nelson Mandela', 'Biography', 3],
  ['The Autobiography of Malcolm X', 'Malcolm X & Alex Haley', 'Biography', 4],
  ['Educated', 'Tara Westover', 'Biography', 4],
  ['Becoming', 'Michelle Obama', 'Biography', 3],
  ['Surely Youre Joking, Mr. Feynman!', 'Richard P. Feynman', 'Biography', 4],
  ['Shoe Dog', 'Phil Knight', 'Biography', 3],
  ['When Breath Becomes Air', 'Paul Kalanithi', 'Biography', 3],

  // Psychology (10)
  ['Thinking, Fast and Slow', 'Daniel Kahneman', 'Psychology', 5],
  ['Atomic Habits', 'James Clear', 'Psychology', 5],
  ['Deep Work', 'Cal Newport', 'Psychology', 4],
  ['Flow', 'Mihaly Csikszentmihalyi', 'Psychology', 3],
  ['Mans Search for Meaning', 'Viktor E. Frankl', 'Psychology', 5],
  ['Influence: The Psychology of Persuasion', 'Robert B. Cialdini', 'Psychology', 4],
  ['Predictably Irrational', 'Dan Ariely', 'Psychology', 3],
  ['Grit', 'Angela Duckworth', 'Psychology', 3],
  ['Quiet', 'Susan Cain', 'Psychology', 3],
  ['The Power of Habit', 'Charles Duhigg', 'Psychology', 4],

  // Economics (8)
  ['The Wealth of Nations', 'Adam Smith', 'Economics', 2],
  ['Capital in the Twenty-First Century', 'Thomas Piketty', 'Economics', 2],
  ['Freakonomics', 'Steven D. Levitt & Stephen J. Dubner', 'Economics', 4],
  ['Why Nations Fail', 'Daron Acemoglu & James A. Robinson', 'Economics', 4],
  ['Nudge', 'Richard H. Thaler & Cass R. Sunstein', 'Economics', 3],
  ['The Psychology of Money', 'Morgan Housel', 'Economics', 5],
  ['Poor Economics', 'Abhijit V. Banerjee & Esther Duflo', 'Economics', 3],
  ['The Intelligent Investor', 'Benjamin Graham', 'Economics', 3],

  // Mathematics (8)
  ['Godel, Escher, Bach', 'Douglas Hofstadter', 'Mathematics', 3],
  ['How to Solve It', 'George Polya', 'Mathematics', 4],
  ['Fermats Enigma', 'Simon Singh', 'Mathematics', 3],
  ['The Man Who Knew Infinity', 'Robert Kanigel', 'Mathematics', 3],
  ['Infinite Powers', 'Steven Strogatz', 'Mathematics', 3],
  ['The Joy of x', 'Steven Strogatz', 'Mathematics', 3],
  ['Linear Algebra Done Right', 'Sheldon Axler', 'Mathematics', 3],
  ['How Not to Be Wrong', 'Jordan Ellenberg', 'Mathematics', 4],
];

function formatDeterministicIsbn13(sequenceNumber: number): string {
  const prefix = `97819000${String(sequenceNumber).padStart(4, '0')}`;
  let sum = 0;
  for (let index = 0; index < 12; index += 1) {
    const digit = Number(prefix[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return `${prefix.slice(0, 3)}-${prefix.slice(3)}${checkDigit}`;
}

export const SAMPLE_BOOKS: readonly SeedBook[] = [
  ...CORE_SAMPLE_BOOKS,
  ...ADDITIONAL_CATALOG_ENTRIES.map(([title, author, category, totalCopies], index) => ({
    title,
    author,
    isbn: formatDeterministicIsbn13(index + 13),
    category,
    totalCopies,
    availableCopies: totalCopies,
  })),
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

function resolveSeedBookLimit(): number {
  const rawLimit = process.env.SEED_BOOK_COUNT;
  if (!rawLimit) {
    return SAMPLE_BOOKS.length;
  }
  const parsed = Number.parseInt(rawLimit, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return SAMPLE_BOOKS.length;
  }
  return Math.min(parsed, SAMPLE_BOOKS.length);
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

  const booksToSeed = SAMPLE_BOOKS.slice(0, resolveSeedBookLimit());

  await prisma.book.createMany({
    data: [...booksToSeed],
    skipDuplicates: true,
  });

  return {
    librarianEmail,
    bookCount: booksToSeed.length,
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
