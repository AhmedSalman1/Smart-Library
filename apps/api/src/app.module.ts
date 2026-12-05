import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard, RolesGuard } from './common/auth/index.js';
import { AppConfigModule, AppConfigService } from './common/config/index.js';
import { HttpErrorFilter } from './common/errors/index.js';
import { HealthModule } from './common/health/index.js';
import { PrismaModule } from './common/prisma/index.js';
import { createStandardSchemaValidationPipe } from './common/validation/index.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { FinesModule } from './modules/fines/fines.module.js';
import { LoansModule } from './modules/loans/loans.module.js';

@Module({
  imports: [
    AppConfigModule.forRoot(),
    JwtModule.registerAsync({
      global: true,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        secret: config.jwtSecret,
        signOptions: {
          algorithm: 'HS256',
          expiresIn: '7d',
        },
        verifyOptions: {
          algorithms: ['HS256'],
        },
      }),
    }),
    PrismaModule,
    HealthModule,
    AuthModule,
    CatalogModule,
    FinesModule,
    LoansModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: HttpErrorFilter,
    },
    {
      provide: APP_PIPE,
      useFactory: createStandardSchemaValidationPipe,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
