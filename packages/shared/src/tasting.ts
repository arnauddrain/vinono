import { z } from 'zod';
import { isoDate, optionalText, timestamps } from './fields.js';

/** A tasting is an opened bottle (or several), logged with its context. */
export const tastingInputSchema = z.object({
  /** Null for tastings imported without a link to their wine. */
  wineId: z.number().int().nullable(),
  date: isoDate,
  bottles: z.number().int().min(1).max(100),
  guests: optionalText,
  occasion: optionalText,
  dishes: optionalText,
  remarks: optionalText,
});

export type TastingInput = z.input<typeof tastingInputSchema>;

export const tastingSchema = z.object({
  id: z.number().int(),
  wineId: z.number().int().nullable(),
  wineName: z.string().nullable(),
  wineVintage: z.number().int().nullable(),
  date: z.string(),
  bottles: z.number().int(),
  /** False for imported tastings: they never change the stock. */
  affectsStock: z.boolean(),
  guests: z.string().nullable(),
  occasion: z.string().nullable(),
  dishes: z.string().nullable(),
  remarks: z.string().nullable(),
  ...timestamps,
});

export type Tasting = z.infer<typeof tastingSchema>;
