import { HttpStatus, Injectable } from '@nestjs/common';
import type { LoginInput, User } from '@mini-library/shared/auth';
import { DomainException } from '../../../../common/errors/index.js';
import { PrismaService } from '../../../../common/prisma/index.js';
import { JwtCookieService } from '../../services/jwt-cookie.service.js';
import { PasswordHasher } from '../../services/password-hasher.service.js';
import { toPublicUser } from '../../services/user-serializer.js';

export interface LoginResult {
  readonly user: User;
  readonly accessToken: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtCookieService: JwtCookieService,
  ) {}

  async execute(input: LoginInput): Promise<LoginResult> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        passwordHash: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new DomainException('INVALID_CREDENTIALS', HttpStatus.UNAUTHORIZED);
    }

    const isPasswordValid = await this.passwordHasher.verify(user.passwordHash, input.password);
    if (!isPasswordValid) {
      throw new DomainException('INVALID_CREDENTIALS', HttpStatus.UNAUTHORIZED);
    }

    const accessToken = await this.jwtCookieService.signAccessToken({
      sub: user.id,
      role: user.role,
    });

    return {
      user: toPublicUser(user),
      accessToken,
    };
  }
}
