import { Inject, Injectable } from '@nestjs/common';
import type { AppConfig } from './env.schema.js';

export const APP_CONFIG = Symbol('APP_CONFIG');

@Injectable()
export class AppConfigService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  get nodeEnv(): AppConfig['nodeEnv'] {
    return this.config.nodeEnv;
  }

  get port(): number {
    return this.config.port;
  }

  get databaseUrl(): string {
    return this.config.databaseUrl;
  }

  get jwtSecret(): string {
    return this.config.jwtSecret;
  }

  get cookieSecure(): boolean {
    return this.config.cookieSecure;
  }

  get corsOrigin(): string {
    return this.config.corsOrigin;
  }

  get corsOrigins(): string[] {
    return this.config.corsOrigin
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0);
  }

  get isProduction(): boolean {
    return this.config.nodeEnv === 'production';
  }
}
