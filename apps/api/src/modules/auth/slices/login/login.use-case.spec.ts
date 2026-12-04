import { HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../../common/errors/index.js';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { UserRole } from '../../../../generated/prisma/client.js';
import type { JwtCookieService } from '../../services/jwt-cookie.service.js';
import type { PasswordHasher } from '../../services/password-hasher.service.js';
import { LoginUseCase } from './login.use-case.js';

describe('LoginUseCase', () => {
  const createdAt = new Date('2026-12-04T12:00:00.000Z');

  it('authenticates a user with normalized email and valid password without exposing passwordHash', async () => {
    const findUnique = vi.fn().mockResolvedValue({
      id: '019501a0-0000-7000-8000-000000000002',
      fullName: 'Library Admin',
      email: 'librarian@minilibrary.local',
      role: UserRole.LIBRARIAN,
      passwordHash: '$argon2id$hashed',
      createdAt,
    });
    const verify = vi.fn().mockResolvedValue(true);
    const signAccessToken = vi.fn().mockResolvedValue('librarian-jwt');

    const useCase = new LoginUseCase(
      { user: { findUnique } } as unknown as PrismaService,
      { verify } as unknown as PasswordHasher,
      { signAccessToken } as unknown as JwtCookieService,
    );

    const result = await useCase.execute({
      email: '  LIBRARIAN@MiniLibrary.LOCAL ',
      password: 'ChangeMe123!',
    });

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: 'librarian@minilibrary.local' },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        passwordHash: true,
        createdAt: true,
      },
    });
    expect(verify).toHaveBeenCalledWith('$argon2id$hashed', 'ChangeMe123!');
    expect(signAccessToken).toHaveBeenCalledWith({
      sub: '019501a0-0000-7000-8000-000000000002',
      role: UserRole.LIBRARIAN,
    });
    expect(result).toEqual({
      user: {
        id: '019501a0-0000-7000-8000-000000000002',
        fullName: 'Library Admin',
        email: 'librarian@minilibrary.local',
        role: 'LIBRARIAN',
        createdAt: '2026-12-04T12:00:00.000Z',
      },
      accessToken: 'librarian-jwt',
    });
    expect('passwordHash' in result.user).toBe(false);
  });

  it('rejects unknown email with 401 INVALID_CREDENTIALS', async () => {
    const verify = vi.fn();
    const useCase = new LoginUseCase(
      { user: { findUnique: vi.fn().mockResolvedValue(null) } } as unknown as PrismaService,
      { verify } as unknown as PasswordHasher,
      { signAccessToken: vi.fn() } as unknown as JwtCookieService,
    );

    try {
      await useCase.execute({ email: 'missing@example.com', password: 'Password123!' });
      expect.unreachable('Expected INVALID_CREDENTIALS');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('INVALID_CREDENTIALS');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    }
    expect(verify).not.toHaveBeenCalled();
  });

  it('rejects wrong password with 401 INVALID_CREDENTIALS', async () => {
    const signAccessToken = vi.fn();
    const useCase = new LoginUseCase(
      {
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: '019501a0-0000-7000-8000-000000000003',
            fullName: 'Sara Member',
            email: 'sara@example.com',
            role: UserRole.MEMBER,
            passwordHash: '$argon2id$hashed',
            createdAt,
          }),
        },
      } as unknown as PrismaService,
      { verify: vi.fn().mockResolvedValue(false) } as unknown as PasswordHasher,
      { signAccessToken } as unknown as JwtCookieService,
    );

    try {
      await useCase.execute({ email: 'sara@example.com', password: 'WrongPassword!' });
      expect.unreachable('Expected INVALID_CREDENTIALS');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('INVALID_CREDENTIALS');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    }
    expect(signAccessToken).not.toHaveBeenCalled();
  });
});
