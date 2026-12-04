import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UserRoleSchema } from '@mini-library/shared/auth';
import { AUTH_COOKIE_NAME } from '@mini-library/shared/common';
import { DomainException } from '../errors/domain.exception.js';
import type { AuthenticatedRequest, JwtAccessPayload } from './auth.types.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';

function isTokenExpiredError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'TokenExpiredError'
  );
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.cookies?.[AUTH_COOKIE_NAME];

    if (typeof token !== 'string' || token.trim().length === 0) {
      throw new DomainException('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
    }

    let payload: JwtAccessPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        algorithms: ['HS256'],
      });
    } catch (error: unknown) {
      if (isTokenExpiredError(error)) {
        throw new DomainException('TOKEN_EXPIRED', HttpStatus.UNAUTHORIZED);
      }
      throw new DomainException('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
    }

    const parsedRole = UserRoleSchema.safeParse(payload.role);
    if (typeof payload.sub !== 'string' || payload.sub.trim().length === 0 || !parsedRole.success) {
      throw new DomainException('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
    }

    request.user = {
      id: payload.sub,
      role: parsedRole.data,
    };

    return true;
  }
}
