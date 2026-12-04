import type { UserRole } from '@mini-library/shared/auth';
import type { Request } from 'express';

export interface JwtAccessPayload {
  readonly sub: string;
  readonly role: UserRole;
  readonly iat?: number;
  readonly exp?: number;
}

export interface AuthenticatedUser {
  readonly id: string;
  readonly role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  cookies: Record<string, string | undefined>;
}
