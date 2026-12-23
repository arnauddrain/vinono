import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { tastingInputSchema, type Tasting } from '@vinono/shared';
import type { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { TastingsService } from './tastings.service.js';

type TastingData = z.output<typeof tastingInputSchema>;

@Controller('tastings')
export class TastingsController {
  constructor(private readonly tastings: TastingsService) {}

  @Get()
  list(): Tasting[] {
    return this.tastings.list();
  }

  @Post()
  create(@Body(new ZodValidationPipe(tastingInputSchema)) data: TastingData): Tasting {
    return this.tastings.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(tastingInputSchema)) data: TastingData,
  ): Tasting {
    return this.tastings.update(id, data);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.tastings.remove(id);
  }
}
