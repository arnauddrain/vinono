import type { ServerResponse } from 'node:http';
import { join, sep } from 'node:path';
import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { AuthController } from './auth/auth.controller.js';
import { CellarsController } from './cellars/cellars.controller.js';
import { CellarsService } from './cellars/cellars.service.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health/health.controller.js';
import { LogsController } from './logs/logs.controller.js';
import { LogsService } from './logs/logs.service.js';
import { SettingsController } from './settings/settings.controller.js';
import { SettingsService } from './settings/settings.service.js';
import { TastingsController } from './tastings/tastings.controller.js';
import { TastingsService } from './tastings/tastings.service.js';
import { WinesController } from './wines/wines.controller.js';
import { WinesService } from './wines/wines.service.js';

const WEB_DIST = join(import.meta.dirname, '../../web/dist');

@Module({
  imports: [
    DatabaseModule,
    ServeStaticModule.forRoot({
      rootPath: WEB_DIST,
      exclude: ['/api/{*path}'],
      serveStaticOptions: {
        setHeaders: (res: ServerResponse, path: string) => {
          // Hashed build assets never change; everything else (index.html, sw.js,
          // manifest) must be revalidated so PWA updates are picked up.
          res.setHeader(
            'Cache-Control',
            path.includes(`${sep}assets${sep}`)
              ? 'public, max-age=31536000, immutable'
              : 'no-cache',
          );
        },
      },
    }),
  ],
  controllers: [
    AuthController,
    HealthController,
    WinesController,
    TastingsController,
    CellarsController,
    SettingsController,
    LogsController,
  ],
  providers: [WinesService, TastingsService, CellarsService, SettingsService, LogsService],
})
export class AppModule {}
