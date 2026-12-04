import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { UserRole } from '@mini-library/shared/auth';
import { AUTH_COOKIE_NAME } from '@mini-library/shared/common';
import type { CookieOptions, Response } from 'express';
import type { JwtAccessPayload } from '../../../common/auth/index.js';
import { AppConfigService } from '../../../common/config/index.js';

export const AUTH_TOKEN_TTL = '7d';
export const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class JwtCookieService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: AppConfigService,
  ) {}

  async signAccessToken(payload: { sub: string; role: UserRole }): Promise<string> {
    return this.jwtService.signAsync(
      {
        sub: payload.sub,
        role: payload.role,
      },
      {
        algorithm: 'HS256',
        expiresIn: AUTH_TOKEN_TTL,
      },
    );
  }

  async verifyAccessToken(token: string): Promise<JwtAccessPayload> {
    return this.jwtService.verifyAsync<JwtAccessPayload>(token, {
      algorithms: ['HS256'],
    });
  }

  attachAuthCookie(res: Response, token: string): void {
    res.cookie(AUTH_COOKIE_NAME, token, this.getBaseCookieOptions(AUTH_COOKIE_MAX_AGE_MS));
  }

  clearAuthCookie(res: Response): void {
    res.cookie(AUTH_COOKIE_NAME, '', {
      ...this.getBaseCookieOptions(0),
      expires: new Date(0),
    });
  }

  private getBaseCookieOptions(maxAge: number): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: this.config.cookieSecure,
      maxAge,
    };
  }
}
