import 'reflect-metadata';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import dotenv from 'dotenv';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { AppConfigService } from './common/config/index.js';

function loadEnvFiles(): void {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  dotenv.config({ path: path.resolve(currentDir, '../.env') });
  dotenv.config({ path: path.resolve(currentDir, '../../../.env') });
}

async function bootstrap(): Promise<void> {
  loadEnvFiles();

  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const config = app.get(AppConfigService);
  await app.listen(config.port, '0.0.0.0');

  const logger = new Logger('Bootstrap');
  logger.log(`Mini Library API listening on port ${config.port} (/api)`);
}

await bootstrap();
