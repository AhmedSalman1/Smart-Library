import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import {
  LoginSchema,
  RegisterMemberSchema,
  type LoginInput,
  type RegisterMemberInput,
  type UserResponse,
} from '@mini-library/shared/auth';
import type { Response } from 'express';
import { CurrentUser, Public, type AuthenticatedUser } from '../../common/auth/index.js';
import { JwtCookieService } from './services/jwt-cookie.service.js';
import { GetCurrentUserUseCase } from './slices/get-current-user/get-current-user.use-case.js';
import { LoginUseCase } from './slices/login/login.use-case.js';
import { LogoutUseCase } from './slices/logout/logout.use-case.js';
import { RegisterMemberUseCase } from './slices/register-member/register-member.use-case.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerMemberUseCase: RegisterMemberUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly jwtCookieService: JwtCookieService,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body({ schema: RegisterMemberSchema }) body: RegisterMemberInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponse> {
    const { user, accessToken } = await this.registerMemberUseCase.execute(body);
    this.jwtCookieService.attachAuthCookie(res, accessToken);
    return { user };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body({ schema: LoginSchema }) body: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponse> {
    const { user, accessToken } = await this.loginUseCase.execute(body);
    this.jwtCookieService.attachAuthCookie(res, accessToken);
    return { user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ): void {
    this.logoutUseCase.execute(user, res);
  }

  @Get('me')
  @HttpCode(HttpStatus.OK)
  async me(@CurrentUser() user: AuthenticatedUser): Promise<UserResponse> {
    return this.getCurrentUserUseCase.execute(user);
  }
}
