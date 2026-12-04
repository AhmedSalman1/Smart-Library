import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import type { JwtCookieService } from '../../services/jwt-cookie.service.js';
import { LogoutUseCase } from './logout.use-case.js';

describe('LogoutUseCase', () => {
  it('clears the auth cookie on the response', () => {
    const clearAuthCookie = vi.fn();
    const useCase = new LogoutUseCase({ clearAuthCookie } as unknown as JwtCookieService);
    const res = {} as Response;

    useCase.execute(
      {
        id: '019501a0-0000-7000-8000-000000000001',
        role: 'MEMBER',
      },
      res,
    );

    expect(clearAuthCookie).toHaveBeenCalledTimes(1);
    expect(clearAuthCookie).toHaveBeenCalledWith(res);
  });
});
