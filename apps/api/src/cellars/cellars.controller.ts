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
  Query,
} from '@nestjs/common';
import {
  cellarInputSchema,
  deleteCellarQuerySchema,
  type Cellar,
  type CellarInput,
  type DeleteCellarQuery,
} from '@vinono/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { CellarsService } from './cellars.service.js';

@Controller('cellars')
export class CellarsController {
  constructor(private readonly cellars: CellarsService) {}

  @Get()
  list(): Cellar[] {
    return this.cellars.list();
  }

  @Post()
  @HttpCode(204)
  create(@Body(new ZodValidationPipe(cellarInputSchema)) data: CellarInput): void {
    this.cellars.create(data);
  }

  @Put(':id')
  @HttpCode(204)
  rename(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(cellarInputSchema)) data: CellarInput,
  ): void {
    this.cellars.rename(id, data);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Query(new ZodValidationPipe(deleteCellarQuerySchema)) query: DeleteCellarQuery,
  ): void {
    this.cellars.remove(id, query.moveTo);
  }
}
