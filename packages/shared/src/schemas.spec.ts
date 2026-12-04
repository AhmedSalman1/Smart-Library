import { describe, expect, it } from 'vitest';
import {
  ApiErrorResponseSchema,
  BookDetailsResponseSchema,
  BookFilterQuerySchema,
  BookIdParamSchema,
  BorrowBookSchema,
  CAIRO_TZ,
  CategoriesResponseSchema,
  ERROR_CODES,
  ErrorCodeSchema,
  FINE_PER_DAY_EGP,
  FineIdParamSchema,
  FineStatusSchema,
  LOAN_DURATION_DAYS,
  LibrarianFinesQuerySchema,
  LibrarianLoanResponseSchema,
  LibrarianLoansQuerySchema,
  LoanIdParamSchema,
  LoanStatusSchema,
  LoginSchema,
  MAX_CONCURRENT_LOANS,
  MemberFinesListResponseSchema,
  MemberFinesQuerySchema,
  MemberLoansListResponseSchema,
  MemberLoansQuerySchema,
  PayFineResponseSchema,
  RegisterMemberSchema,
  ReturnBookResponseSchema,
  UserResponseSchema,
  UserRoleSchema,
} from './index.js';

const VALID_UUID = '0195f1b2-3c4d-7e8f-9a0b-1c2d3e4f5a6b';
const VALID_ISO = '2026-12-17T21:59:59.000Z';

describe('common constants and error schemas', () => {
  it('exports approved domain constants', () => {
    expect(MAX_CONCURRENT_LOANS).toBe(3);
    expect(LOAN_DURATION_DAYS).toBe(14);
    expect(FINE_PER_DAY_EGP).toBe(5);
    expect(CAIRO_TZ).toBe('Africa/Cairo');
  });

  it('validates all 23 machine-readable error codes and standard error envelope', () => {
    expect(ERROR_CODES).toHaveLength(23);
    for (const code of ERROR_CODES) {
      expect(ErrorCodeSchema.parse(code)).toBe(code);
    }

    const parsed = ApiErrorResponseSchema.parse({
      error: {
        code: 'LOAN_LIMIT_REACHED',
        params: { max: 3 },
        fieldErrors: {
          email: [{ code: 'VALIDATION_EMAIL_INVALID' }],
        },
      },
    });
    expect(parsed.error.code).toBe('LOAN_LIMIT_REACHED');
    expect(parsed.error.params).toEqual({ max: 3 });
  });
});

describe('auth schemas', () => {
  it('exposes Standard Schema v1 interface for NestJS 12', () => {
    expect('~standard' in RegisterMemberSchema).toBe(true);
    expect('~standard' in LoginSchema).toBe(true);
  });

  it('parses valid registration input and normalizes email', () => {
    const result = RegisterMemberSchema.parse({
      fullName: '  Amina Hassan  ',
      email: '  Amina.Hassan@Example.COM ',
      password: 'password123',
    });
    expect(result).toEqual({
      fullName: 'Amina Hassan',
      email: 'amina.hassan@example.com',
      password: 'password123',
    });
  });

  it('emits machine-readable VALIDATION_* codes on invalid registration payloads', () => {
    const empty = RegisterMemberSchema.safeParse({ fullName: '', email: '', password: '' });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      const codes = empty.error.issues.map((i) => i.message);
      expect(codes).toContain('VALIDATION_REQUIRED');
    }

    const shortPw = RegisterMemberSchema.safeParse({
      fullName: 'A',
      email: 'not-an-email',
      password: '1234567',
    });
    expect(shortPw.success).toBe(false);
    if (!shortPw.success) {
      const byPath = Object.fromEntries(
        shortPw.error.issues.map((i) => [i.path.join('.'), i.message]),
      );
      expect(byPath.fullName).toBe('VALIDATION_MIN_LENGTH');
      expect(byPath.email).toBe('VALIDATION_EMAIL_INVALID');
      expect(byPath.password).toBe('VALIDATION_PASSWORD_MIN');
    }
  });

  it('validates login, roles, and user response', () => {
    expect(UserRoleSchema.parse('MEMBER')).toBe('MEMBER');
    expect(UserRoleSchema.parse('LIBRARIAN')).toBe('LIBRARIAN');

    const login = LoginSchema.parse({ email: 'USER@Test.com', password: 'secret' });
    expect(login.email).toBe('user@test.com');

    const response = UserResponseSchema.parse({
      user: {
        id: VALID_UUID,
        fullName: 'Amina Hassan',
        email: 'amina@example.com',
        role: 'MEMBER',
        createdAt: VALID_ISO,
      },
    });
    expect(response.user.role).toBe('MEMBER');
  });
});

describe('catalog schemas', () => {
  it('applies default pagination limit 12 and parses boolean query params accurately', () => {
    const defaults = BookFilterQuerySchema.parse({});
    expect(defaults).toEqual({ page: 1, limit: 12 });

    const filtered = BookFilterQuerySchema.parse({
      q: '  Clean Code  ',
      category: '',
      availableOnly: 'false',
      page: '2',
      limit: '24',
    });
    expect(filtered).toEqual({
      q: 'Clean Code',
      category: undefined,
      availableOnly: false,
      page: 2,
      limit: 24,
    });

    const availTrue = BookFilterQuerySchema.parse({ availableOnly: 'true' });
    expect(availTrue.availableOnly).toBe(true);
  });

  it('rejects out-of-range pagination limit and invalid book UUIDs with VALIDATION_* codes', () => {
    const tooHigh = BookFilterQuerySchema.safeParse({ limit: 51 });
    expect(tooHigh.success).toBe(false);
    if (!tooHigh.success) {
      expect(tooHigh.error.issues[0]?.message).toBe('VALIDATION_MAX_LENGTH');
    }

    const badId = BookIdParamSchema.safeParse({ id: 'invalid-uuid' });
    expect(badId.success).toBe(false);
    if (!badId.success) {
      expect(badId.error.issues[0]?.message).toBe('VALIDATION_UUID_INVALID');
    }
  });

  it('validates book details and categories responses', () => {
    const details = BookDetailsResponseSchema.parse({
      book: {
        id: VALID_UUID,
        title: 'Clean Architecture',
        author: 'Robert C. Martin',
        isbn: '9780134494166',
        category: 'Software Engineering',
        totalCopies: 3,
        availableCopies: 2,
        createdAt: VALID_ISO,
      },
    });
    expect(details.book.availableCopies).toBe(2);

    const categories = CategoriesResponseSchema.parse({ categories: ['Fiction', 'History'] });
    expect(categories.categories).toHaveLength(2);
  });
});

describe('loans schemas', () => {
  it('applies default pagination limit 20 and validates UUIDs and statuses', () => {
    expect(LoanStatusSchema.parse('ACTIVE')).toBe('ACTIVE');
    expect(LoanStatusSchema.parse('RETURNED')).toBe('RETURNED');

    expect(MemberLoansQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(LibrarianLoansQuerySchema.parse({ overdueOnly: 'true', q: 'Amina' })).toEqual({
      page: 1,
      limit: 20,
      overdueOnly: true,
      q: 'Amina',
    });

    expect(BorrowBookSchema.parse({ bookId: VALID_UUID })).toEqual({ bookId: VALID_UUID });
    const badBorrow = BorrowBookSchema.safeParse({ bookId: '123' });
    expect(badBorrow.success).toBe(false);
    if (!badBorrow.success) {
      expect(badBorrow.error.issues[0]?.message).toBe('VALIDATION_UUID_INVALID');
    }

    const badLoanId = LoanIdParamSchema.safeParse({ id: 'not-a-uuid' });
    expect(badLoanId.success).toBe(false);
    if (!badLoanId.success) {
      expect(badLoanId.error.issues[0]?.message).toBe('VALIDATION_UUID_INVALID');
    }
  });

  it('validates member loan list, librarian loan, and return book responses', () => {
    const baseLoan = {
      id: VALID_UUID,
      status: 'ACTIVE' as const,
      borrowedAt: VALID_ISO,
      dueAt: VALID_ISO,
      returnedAt: null,
      returnedByLibrarianId: null,
      isOverdue: false,
      liveLateDays: 0,
      liveAccruedFineEgp: 0,
      book: {
        id: VALID_UUID,
        title: 'Dune',
        author: 'Frank Herbert',
        category: 'Sci-Fi',
      },
    };

    const memberList = MemberLoansListResponseSchema.parse({
      items: [baseLoan],
      meta: { page: 1, limit: 20, totalItems: 1, totalPages: 1 },
      summary: { activeCount: 1, maxConcurrentLoans: 3, overdueCount: 0 },
    });
    expect(memberList.summary.maxConcurrentLoans).toBe(3);

    const librarianLoan = LibrarianLoanResponseSchema.parse({
      ...baseLoan,
      member: { id: VALID_UUID, fullName: 'Amina Hassan', email: 'amina@example.com' },
    });
    expect(librarianLoan.member.email).toBe('amina@example.com');

    const returned = ReturnBookResponseSchema.parse({
      loan: {
        ...librarianLoan,
        status: 'RETURNED',
        returnedAt: VALID_ISO,
        returnedByLibrarianId: VALID_UUID,
      },
      fine: null,
    });
    expect(returned.fine).toBeNull();
  });
});

describe('fines schemas', () => {
  it('applies default pagination limit 20 and validates UUIDs and statuses', () => {
    expect(FineStatusSchema.parse('UNPAID')).toBe('UNPAID');
    expect(FineStatusSchema.parse('PAID')).toBe('PAID');

    expect(MemberFinesQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(LibrarianFinesQuerySchema.parse({ status: 'UNPAID', q: 'Dune' })).toEqual({
      page: 1,
      limit: 20,
      status: 'UNPAID',
      q: 'Dune',
    });

    const badFineId = FineIdParamSchema.safeParse({ id: 'bad' });
    expect(badFineId.success).toBe(false);
    if (!badFineId.success) {
      expect(badFineId.error.issues[0]?.message).toBe('VALIDATION_UUID_INVALID');
    }
  });

  it('validates member fines list and librarian pay fine responses', () => {
    const fine = {
      id: VALID_UUID,
      loanId: VALID_UUID,
      lateDays: 3,
      amountEgp: 15,
      status: 'UNPAID' as const,
      paidAt: null,
      paidByLibrarianId: null,
      createdAt: VALID_ISO,
      book: { id: VALID_UUID, title: 'Dune', author: 'Frank Herbert' },
    };

    const list = MemberFinesListResponseSchema.parse({
      items: [fine],
      meta: { page: 1, limit: 20, totalItems: 1, totalPages: 1 },
      summary: { unpaidCount: 1, totalUnpaidEgp: 15 },
    });
    expect(list.summary.totalUnpaidEgp).toBe(15);

    const paid = PayFineResponseSchema.parse({
      fine: {
        ...fine,
        status: 'PAID',
        paidAt: VALID_ISO,
        paidByLibrarianId: VALID_UUID,
        member: { id: VALID_UUID, fullName: 'Amina Hassan', email: 'amina@example.com' },
      },
    });
    expect(paid.fine.status).toBe('PAID');
  });
});
