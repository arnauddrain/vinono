import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { HealthResponse } from '@vinono/shared';
import { DatabaseService } from '../database/database.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  check(@Res({ passthrough: true }) res: Response): HealthResponse {
    const databaseOk = this.database.isHealthy();
    if (!databaseOk) res.status(503);
    return {
      status: databaseOk ? 'ok' : 'error',
      database: databaseOk ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
    };
  }
}
