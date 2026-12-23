import { Injectable, NotFoundException } from '@nestjs/common';
import type { Tasting, tastingInputSchema } from '@vinono/shared';
import { desc, eq, getTableColumns, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { DatabaseService } from '../database/database.service.js';
import { changedFields, writeLog } from '../database/log.js';
import { tastings, wines } from '../database/schema.js';
import type { Db } from '../database/types.js';
import { assertBottlesLeft, assertWineExists } from '../wines/wines.service.js';

type TastingData = z.output<typeof tastingInputSchema>;
type TastingRow = typeof tastings.$inferSelect & {
  wineName: string | null;
  wineVintage: number | null;
};

export function toTasting(row: TastingRow): Tasting {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Adds (or, with a negative count, puts back) drunk bottles on a wine. */
function drink(db: Db, wineId: number | null, bottles: number): void {
  if (wineId === null) return;
  if (bottles > 0) assertBottlesLeft(db, wineId, bottles);
  db.update(wines)
    .set({ bottlesDrunk: sql`${wines.bottlesDrunk} + ${bottles}` })
    .where(eq(wines.id, wineId))
    .run();
}

@Injectable()
export class TastingsService {
  constructor(private readonly database: DatabaseService) {}

  list(): Tasting[] {
    return this.select(this.database.db)
      .orderBy(desc(tastings.date), desc(tastings.id))
      .all()
      .map(toTasting);
  }

  create(data: TastingData): Tasting {
    return this.database.db.transaction((tx) => {
      drink(tx, data.wineId, data.bottles);
      const { id } = tx.insert(tastings).values(data).returning({ id: tastings.id }).get();
      writeLog(tx, { action: 'create', entityType: 'tasting', entityId: id, details: data });
      return this.find(tx, id);
    });
  }

  update(id: number, data: TastingData): Tasting {
    return this.database.db.transaction((tx) => {
      const before = this.findRow(tx, id);
      if (before.affectsStock) {
        drink(tx, before.wineId, -before.bottles);
        drink(tx, data.wineId, data.bottles);
      } else if (data.wineId !== null) {
        assertWineExists(tx, data.wineId);
      }
      tx.update(tastings).set(data).where(eq(tastings.id, id)).run();
      writeLog(tx, {
        action: 'update',
        entityType: 'tasting',
        entityId: id,
        details: changedFields(before, data),
      });
      return this.find(tx, id);
    });
  }

  /** Deleting a tasting puts its bottles back in the cellar (unless it was imported). */
  remove(id: number): void {
    this.database.db.transaction((tx) => {
      const before = this.findRow(tx, id);
      if (before.affectsStock) drink(tx, before.wineId, -before.bottles);
      tx.delete(tastings).where(eq(tastings.id, id)).run();
      writeLog(tx, {
        action: 'delete',
        entityType: 'tasting',
        entityId: id,
        details: { date: before.date, wineId: before.wineId, bottles: before.bottles },
      });
    });
  }

  private select(db: Db) {
    return db
      .select({ ...getTableColumns(tastings), wineName: wines.name, wineVintage: wines.vintage })
      .from(tastings)
      .leftJoin(wines, eq(tastings.wineId, wines.id));
  }

  private findRow(db: Db, id: number) {
    const row = db.select().from(tastings).where(eq(tastings.id, id)).get();
    if (!row) throw new NotFoundException('Cette dégustation n’existe pas ou a été supprimée');
    return row;
  }

  private find(db: Db, id: number): Tasting {
    const row = this.select(db).where(eq(tastings.id, id)).get();
    if (!row) throw new NotFoundException('Cette dégustation n’existe pas ou a été supprimée');
    return toTasting(row);
  }
}
