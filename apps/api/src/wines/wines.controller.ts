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
import {
  addBottlesInputSchema,
  wineInputSchema,
  type AddBottlesInput,
  type Tasting,
  type Wine,
  type WineSuggestions,
} from '@vinono/shared';
import type { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { WinesService } from './wines.service.js';

type WineData = z.output<typeof wineInputSchema>;

@Controller('wines')
export class WinesController {
  constructor(private readonly wines: WinesService) {}

  @Get()
  list(): Wine[] {
    return this.wines.list();
  }

  @Get('suggestions')
  suggestions(): WineSuggestions {
    return this.wines.suggestions();
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): { wine: Wine; tastings: Tasting[] } {
    return this.wines.get(id);
  }

  @Post()
  create(@Body(new ZodValidationPipe(wineInputSchema)) data: WineData): Wine {
    return this.wines.create(data);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(wineInputSchema)) data: WineData,
  ): Wine {
    return this.wines.update(id, data);
  }

  @Post(':id/bottles')
  addBottles(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(addBottlesInputSchema)) data: AddBottlesInput,
  ): Wine {
    return this.wines.addBottles(id, data);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.wines.remove(id);
  }
}
