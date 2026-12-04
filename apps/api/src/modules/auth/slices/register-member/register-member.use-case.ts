import { HttpStatus, Injectable } from '@nestjs/common';
import type { RegisterMemberInput, User } from '@mini-library/shared/auth';
import { DomainException } from '../../../../common/errors/index.js';
import { PrismaService } from '../../../../common/prisma/index.js';
import { Prisma, UserRole } from '../../../../generated/prisma/client.js';
import { JwtCookieService } from '../../services/jwt-cookie.service.js';
import { PasswordHasher } from '../../services/password-hasher.service.js';
import { toPublicUser } from '../../services/user-serializer.js';

export interface RegisterMemberResult {
  readonly user: User;
  readonly accessToken: string;
}

function isUniqueConstraintViolation(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === 'P2002';
  }
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

@Injectable()
export class RegisterMemberUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtCookieService: JwtCookieService,
  ) {}

  async execute(input: RegisterMemberInput): Promise<RegisterMemberResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const trimmedFullName = input.fullName.trim();

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      throw new DomainException('EMAIL_ALREADY_EXISTS', HttpStatus.CONFLICT);
    }

    const passwordHash = await this.passwordHasher.hash(input.password);

    let createdUser: {
      id: string;
      fullName: string;
      email: string;
      role: UserRole;
      createdAt: Date;
    };

    try {
      createdUser = await this.prisma.user.create({
        data: {
          fullName: trimmedFullName,
          email: normalizedEmail,
          passwordHash,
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
    } catch (error: unknown) {
      if (isUniqueConstraintViolation(error)) {
        throw new DomainException('EMAIL_ALREADY_EXISTS', HttpStatus.CONFLICT);
      }
      throw error;
    }

    const accessToken = await this.jwtCookieService.signAccessToken({
      sub: createdUser.id,
      role: createdUser.role,
    });

    return {
      user: toPublicUser(createdUser),
      accessToken,
    };
  }
}
