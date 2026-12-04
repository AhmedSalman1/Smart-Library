import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { JwtCookieService } from './services/jwt-cookie.service.js';
import { PasswordHasher } from './services/password-hasher.service.js';
import { GetCurrentUserUseCase } from './slices/get-current-user/get-current-user.use-case.js';
import { LoginUseCase } from './slices/login/login.use-case.js';
import { LogoutUseCase } from './slices/logout/logout.use-case.js';
import { RegisterMemberUseCase } from './slices/register-member/register-member.use-case.js';

@Module({
  controllers: [AuthController],
  providers: [
    PasswordHasher,
    JwtCookieService,
    RegisterMemberUseCase,
    LoginUseCase,
    LogoutUseCase,
    GetCurrentUserUseCase,
  ],
})
export class AuthModule {}
