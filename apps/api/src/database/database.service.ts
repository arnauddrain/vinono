import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { sql } from 'drizzle-orm';
import { loadConfig } from '../config.js';
import * as schema from './schema.js';

const MIGRATIONS_FOLDER = join(import.meta.dirname, '../../drizzle');

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly sqlite: Database.Database;
  readonly db: BetterSQLite3Database<typeof schema>;

  constructor() {
    const { databasePath } = loadConfig();
    mkdirSync(dirname(databasePath), { recursive: true });

    this.sqlite = new Database(databasePath);
    this.sqlite.pragma('journal_mode = WAL');
    this.sqlite.pragma('foreign_keys = ON');
    this.db = drizzle(this.sqlite, { schema });

    migrate(this.db, { migrationsFolder: MIGRATIONS_FOLDER });
    this.logger.log(`SQLite database ready at ${databasePath}`);
  }

  isHealthy(): boolean {
    try {
      return this.db.get<{ ok: number }>(sql`select 1 as ok`).ok === 1;
    } catch (error) {
      this.logger.error('Database health check failed', error);
      return false;
    }
  }

  onApplicationShutdown(): void {
    this.sqlite.close();
  }
}
