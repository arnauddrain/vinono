import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Journal of important user actions (creation, edition, deletion…). */
export const logs = sqliteTable(
  'logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(cast(unixepoch('subsec') * 1000 as integer))`),
    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),
    /** Kind of record concerned, e.g. "wine" or "bottle". */
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id'),
    /** Free-form context, e.g. the changed fields. */
    details: text('details', { mode: 'json' }),
  },
  (table) => [index('logs_created_at_idx').on(table.createdAt)],
);
