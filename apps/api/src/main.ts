import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { requireSession } from './auth/auth.middleware.js';
import { loadConfig } from './config.js';

async function bootstrap() {
  const config = loadConfig();
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();

  // Registered before the routes: every API route needs a session, except the public ones.
  app.use(requireSession(config.credentials));

  await app.listen(config.port, '0.0.0.0');
  logger.log(`Vinono listening on http://localhost:${config.port}`);
}

void bootstrap();
