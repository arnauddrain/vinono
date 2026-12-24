import { z } from 'zod';

export const cellarInputSchema = z.object({
  name: z.string().trim().min(1, 'Le nom de la cave est obligatoire').max(100),
});

export type CellarInput = z.output<typeof cellarInputSchema>;

/** Query string of `DELETE /api/cellars/:id`. */
export const deleteCellarQuerySchema = z.object({
  /** Cellar that receives the wines. Required unless the deleted cellar is empty. */
  moveTo: z.coerce.number().int().optional(),
});

export type DeleteCellarQuery = z.output<typeof deleteCellarQuerySchema>;

export interface Cellar {
  id: number;
  name: string;
  /** Every wine stored there, fully drunk ones included. */
  wines: number;
  /** Bottles left. */
  bottles: number;
}
