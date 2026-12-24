import { z } from 'zod';

export const settingsSchema = z.object({
  /** Cellar shown first in the list and prefilled on new wines. Null: all cellars. */
  defaultCellarId: z.number().int().nullable(),
});

export type Settings = z.output<typeof settingsSchema>;
