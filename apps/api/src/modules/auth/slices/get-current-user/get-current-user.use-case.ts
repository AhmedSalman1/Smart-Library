import { HttpStatus, Injectable } from '@nestjs/common';
import type { UserResponse } from '@mini-library/shared/auth';
import type { AuthenticatedUser } from '../../../../common/auth/index.js';
import { DomainException } from '../../../../common/errors/index.js';
import { PrismaService } from '../../../../common/prisma/index.js';
import { toPublicUser } from '../../services/user-serializer.js';

@Injectable()
export class GetCurrentUserUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(currentUser: AuthenticatedUser): Promise<UserResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: currentUser.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new DomainException('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
    }

    return {
      user: toPublicUser(user),
    };
  }
}
