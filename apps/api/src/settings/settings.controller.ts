import { Body, Controller, Get, Put } from '@nestjs/common';
import { settingsSchema, type Settings } from '@vinono/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { SettingsService } from './settings.service.js';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  get(): Settings {
    return this.settings.get();
  }

  @Put()
  update(@Body(new ZodValidationPipe(settingsSchema)) data: Settings): Settings {
    return this.settings.update(data);
  }
}
