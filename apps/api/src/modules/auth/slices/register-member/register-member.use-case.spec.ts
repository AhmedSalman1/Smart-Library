import { HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../../common/errors/index.js';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { UserRole } from '../../../../generated/prisma/client.js';
import type { JwtCookieService } from '../../services/jwt-cookie.service.js';
import type { PasswordHasher } from '../../services/password-hasher.service.js';
import { RegisterMemberUseCase } from './register-member.use-case.js';

describe('RegisterMemberUseCase', () => {
  const createdAt = new Date('2026-12-04T12:00:00.000Z');

  it('normalizes email, hashes password with argon2id, creates MEMBER user, and signs JWT', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const create = vi.fn().mockResolvedValue({
      id: '019501a0-0000-7000-8000-000000000001',
      fullName: 'Nadia Hassan',
      email: 'nadia@example.com',
      role: UserRole.MEMBER,
      createdAt,
    });
    const hash = vi.fn().mockResolvedValue('$argon2id$hashed');
    const signAccessToken = vi.fn().mockResolvedValue('signed-token');

    const useCase = new RegisterMemberUseCase(
      { user: { findUnique, create } } as unknown as PrismaService,
      { hash } as unknown as PasswordHasher,
      { signAccessToken } as unknown as JwtCookieService,
    );

    const result = await useCase.execute({
      fullName: '  Nadia Hassan  ',
      email: '  Nadia@Example.COM ',
      password: 'Password123!',
    });

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: 'nadia@example.com' },
      select: { id: true },
    });
    expect(hash).toHaveBeenCalledWith('Password123!');
    expect(create).toHaveBeenCalledWith({
      data: {
        fullName: 'Nadia Hassan',
        email: 'nadia@example.com',
        passwordHash: '$argon2id$hashed',
        role: UserRole.MEMBER,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
    expect(signAccessToken).toHaveBeenCalledWith({
      sub: '019501a0-0000-7000-8000-000000000001',
      role: UserRole.MEMBER,
    });
    expect(result).toEqual({
      user: {
        id: '019501a0-0000-7000-8000-000000000001',
        fullName: 'Nadia Hassan',
        email: 'nadia@example.com',
        role: 'MEMBER',
        createdAt: '2026-12-04T12:00:00.000Z',
      },
      accessToken: 'signed-token',
    });
  });

  it('rejects duplicate email with 409 EMAIL_ALREADY_EXISTS before hashing', async () => {
    const findUnique = vi.fn().mockResolvedValue({ id: 'existing-id' });
    const hash = vi.fn();
    const create = vi.fn();

    const useCase = new RegisterMemberUseCase(
      { user: { findUnique, create } } as unknown as PrismaService,
      { hash } as unknown as PasswordHasher,
      { signAccessToken: vi.fn() } as unknown as JwtCookieService,
    );

    const promise = useCase.execute({
      fullName: 'Nadia Hassan',
      email: 'NADIA@example.com',
      password: 'Password123!',
    });

    await expect(promise).rejects.toBeInstanceOf(DomainException);
    await expect(promise).rejects.toMatchObject({
      code: 'EMAIL_ALREADY_EXISTS',
    });
    expect(hash).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('maps concurrent Prisma P2002 unique violation to 409 EMAIL_ALREADY_EXISTS', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const create = vi.fn().mockRejectedValue({ code: 'P2002' });

    const useCase = new RegisterMemberUseCase(
      { user: { findUnique, create } } as unknown as PrismaService,
      { hash: vi.fn().mockResolvedValue('$argon2id$hashed') } as unknown as PasswordHasher,
      { signAccessToken: vi.fn() } as unknown as JwtCookieService,
    );

    try {
      await useCase.execute({
        fullName: 'Nadia Hassan',
        email: 'nadia@example.com',
        password: 'Password123!',
      });
      expect.unreachable('Expected EMAIL_ALREADY_EXISTS');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('EMAIL_ALREADY_EXISTS');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.CONFLICT);
    }
  });
});
