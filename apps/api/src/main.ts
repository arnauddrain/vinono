import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { basicAuth } from './auth/basic-auth.middleware.js';
import { loadConfig } from './config.js';

async function bootstrap() {
  const config = loadConfig();
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();

  // Registered before static files are mounted, so it protects the whole site.
  if (config.basicAuth) {
    app.use(basicAuth(config.basicAuth));
  } else {
    logger.warn(
      'BASIC_AUTH_USER / BASIC_AUTH_PASSWORD not set: authentication is DISABLED (development only).',
    );
  }

  await app.listen(config.port, '0.0.0.0');
  logger.log(`Vinono listening on http://localhost:${config.port}`);
}

void bootstrap();
