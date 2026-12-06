import type { INestApplication } from '@nestjs/common';
import type { Express } from 'express';
import cookieParser from 'cookie-parser';
import { AppConfigService } from './common/config/index.js';

export function configureApp(app: INestApplication): void {
  const config = app.get(AppConfigService);

  const httpInstance = app.getHttpAdapter().getInstance() as Express;
  httpInstance.set('trust proxy', 1);

  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
  });
  app.enableShutdownHooks();
}
