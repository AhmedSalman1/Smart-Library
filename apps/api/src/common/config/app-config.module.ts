import { type DynamicModule, Global, Module } from '@nestjs/common';
import { APP_CONFIG, AppConfigService } from './app-config.service.js';
import { parseEnv } from './env.schema.js';

@Global()
@Module({})
export class AppConfigModule {
  static forRoot(rawEnv?: Record<string, string | undefined>): DynamicModule {
    return {
      module: AppConfigModule,
      providers: [
        {
          provide: APP_CONFIG,
          useFactory: () => parseEnv(rawEnv ?? process.env),
        },
        AppConfigService,
      ],
      exports: [APP_CONFIG, AppConfigService],
    };
  }
}
