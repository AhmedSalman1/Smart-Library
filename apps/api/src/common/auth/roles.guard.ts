import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@mini-library/shared/auth';
import { DomainException } from '../errors/domain.exception.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { ROLES_KEY } from './roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new DomainException('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
    }

    if (!requiredRoles.includes(user.role)) {
      throw new DomainException('FORBIDDEN_ROLE', HttpStatus.FORBIDDEN, {
        requiredRole: requiredRoles.join(', '),
      });
    }

    return true;
  }
}
