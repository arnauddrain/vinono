import type { LogEntityType } from '@vinono/shared';
import { logs } from './schema.js';
import type { Db } from './types.js';

type LogEntry = Omit<typeof logs.$inferInsert, 'id' | 'createdAt' | 'entityType'> & {
  entityType: LogEntityType;
};

/** Records an important user action in the `logs` table. */
export function writeLog(db: Db, entry: LogEntry): void {
  db.insert(logs).values(entry).run();
}

/** Fields whose value differs between two versions of a record. */
export function changedFields<T extends object>(
  before: T,
  after: Partial<T>,
): Record<string, { from: unknown; to: unknown }> {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of Object.keys(after) as (keyof T)[]) {
    if (before[key] !== after[key]) {
      changes[String(key)] = { from: before[key], to: after[key] };
    }
  }
  return changes;
}
