import { Injectable } from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedUser } from '../../../../common/auth/index.js';
import { JwtCookieService } from '../../services/jwt-cookie.service.js';

@Injectable()
export class LogoutUseCase {
  constructor(private readonly jwtCookieService: JwtCookieService) {}

  execute(_currentUser: AuthenticatedUser, res: Response): void {
    this.jwtCookieService.clearAuthCookie(res);
  }
}
