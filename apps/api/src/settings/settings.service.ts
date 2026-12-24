import { Injectable } from '@nestjs/common';
import type { Settings } from '@vinono/shared';
import { findCellar } from '../cellars/cellars.service.js';
import { DatabaseService } from '../database/database.service.js';
import { changedFields, writeLog } from '../database/log.js';
import { settings } from '../database/schema.js';
import type { Db } from '../database/types.js';

@Injectable()
export class SettingsService {
  constructor(private readonly database: DatabaseService) {}

  get(): Settings {
    return this.read(this.database.db);
  }

  update(data: Settings): Settings {
    return this.database.db.transaction((tx) => {
      // Log cellars by name: they stay readable once the cellar is deleted.
      const names = ({ defaultCellarId }: Settings) => ({
        defaultCellar: defaultCellarId === null ? null : findCellar(tx, defaultCellarId).name,
      });
      const details = changedFields(names(this.read(tx)), names(data));
      tx.insert(settings)
        .values({ id: 1, ...data })
        .onConflictDoUpdate({ target: settings.id, set: data })
        .run();
      writeLog(tx, { action: 'update', entityType: 'settings', details });
      return this.read(tx);
    });
  }

  private read(db: Db): Settings {
    const row = db.select({ defaultCellarId: settings.defaultCellarId }).from(settings).get();
    return row ?? { defaultCellarId: null };
  }
}
