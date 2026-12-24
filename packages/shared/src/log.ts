import { z } from 'zod';

export const logActions = ['create', 'update', 'delete'] as const;
export type LogAction = (typeof logActions)[number];

export const logEntityTypes = [
  'wine',
  'tasting',
  'producer',
  'cellar',
  'settings',
  'import',
] as const;
export type LogEntityType = (typeof logEntityTypes)[number];

/** Query string of `GET /api/logs`. */
export const logQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  order: z.enum(['desc', 'asc']).default('desc'),
  action: z.enum(logActions).optional(),
  entityType: z.enum(logEntityTypes).optional(),
});

export type LogQuery = z.output<typeof logQuerySchema>;

export interface Log {
  id: number;
  createdAt: string;
  action: LogAction;
  entityType: LogEntityType;
  entityId: number | null;
  /** Name of the wine or producer concerned, when still known. */
  name: string | null;
  vintage: number | null;
  /** Created or deleted values, or `{ field: { from, to } }` for an update. */
  details: Record<string, unknown> | null;
}

export interface LogPage {
  logs: Log[];
  total: number;
  pageCount: number;
}
