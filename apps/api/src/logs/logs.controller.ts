import { Controller, Get, Query } from '@nestjs/common';
import { logQuerySchema, type LogPage, type LogQuery } from '@vinono/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { LogsService } from './logs.service.js';

@Controller('logs')
export class LogsController {
  constructor(private readonly logs: LogsService) {}

  @Get()
  list(@Query(new ZodValidationPipe(logQuerySchema)) query: LogQuery): LogPage {
    return this.logs.list(query);
  }
}
