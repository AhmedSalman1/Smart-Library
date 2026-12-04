import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppConfigService } from './common/config/index.js';

export function configureApp(app: INestApplication): void {
  const config = app.get(AppConfigService);

  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
  });
  app.enableShutdownHooks();
}
