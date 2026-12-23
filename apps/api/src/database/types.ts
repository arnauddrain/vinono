import type { RunResult } from 'better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import type * as schema from './schema.js';

/** The database or a transaction: both can run the same queries. */
export type Db = BaseSQLiteDatabase<'sync', RunResult, typeof schema>;
