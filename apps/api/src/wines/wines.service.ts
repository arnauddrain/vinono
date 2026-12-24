import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  AddBottlesInput,
  Tasting,
  Wine,
  WineSuggestions,
  wineInputSchema,
} from '@vinono/shared';
import { asc, desc, eq, getTableColumns, isNotNull, sql } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';
import type { z } from 'zod';
import { findCellar } from '../cellars/cellars.service.js';
import { DatabaseService } from '../database/database.service.js';
import { changedFields, writeLog } from '../database/log.js';
import { cellars, producers, tastings, wines } from '../database/schema.js';
import type { Db } from '../database/types.js';
import { toTasting } from '../tastings/tastings.service.js';

type WineData = z.output<typeof wineInputSchema>;
type WineRow = typeof wines.$inferSelect & {
  producerName: string | null;
  cellar: string | null;
};

export function toWine(row: WineRow): Wine {
  return {
    ...row,
    bottlesRemaining: row.bottlesBought - row.bottlesDrunk,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function selectWines(db: Db) {
  return db
    .select({ ...getTableColumns(wines), producerName: producers.name, cellar: cellars.name })
    .from(wines)
    .leftJoin(producers, eq(wines.producerId, producers.id))
    .leftJoin(cellars, eq(wines.cellarId, cellars.id));
}

/** Finds a producer by name (case-insensitive), creating it if needed. */
function producerIdFor(db: Db, name: string | null): number | null {
  if (!name) return null;
  const existing = db
    .select({ id: producers.id })
    .from(producers)
    .where(sql`lower(${producers.name}) = lower(${name})`)
    .get();
  if (existing) return existing.id;

  const created = db.insert(producers).values({ name }).returning({ id: producers.id }).get();
  writeLog(db, {
    action: 'create',
    entityType: 'producer',
    entityId: created.id,
    details: { name },
  });
  return created.id;
}

function toColumns(db: Db, data: WineData) {
  if (data.cellarId !== null) findCellar(db, data.cellarId);
  const { producerName, ...columns } = data;
  return { ...columns, producerId: producerIdFor(db, producerName) };
}

@Injectable()
export class WinesService {
  constructor(private readonly database: DatabaseService) {}

  list(): Wine[] {
    return selectWines(this.database.db)
      .orderBy(asc(sql`lower(${wines.name})`), asc(wines.vintage))
      .all()
      .map(toWine);
  }

  get(id: number): { wine: Wine; tastings: Tasting[] } {
    const db = this.database.db;
    const wine = this.find(db, id);
    const rows = db
      .select({ ...getTableColumns(tastings), wineName: wines.name, wineVintage: wines.vintage })
      .from(tastings)
      .leftJoin(wines, eq(tastings.wineId, wines.id))
      .where(eq(tastings.wineId, id))
      .orderBy(desc(tastings.date), desc(tastings.id))
      .all();
    return { wine, tastings: rows.map(toTasting) };
  }

  create(data: WineData): Wine {
    return this.database.db.transaction((tx) => {
      const { id } = tx.insert(wines).values(toColumns(tx, data)).returning({ id: wines.id }).get();
      writeLog(tx, { action: 'create', entityType: 'wine', entityId: id, details: data });
      return this.find(tx, id);
    });
  }

  update(id: number, data: WineData): Wine {
    return this.database.db.transaction((tx) => {
      const before = this.find(tx, id);
      tx.update(wines).set(toColumns(tx, data)).where(eq(wines.id, id)).run();
      const after = this.find(tx, id);
      // Also log the cellar's name: it stays readable once the cellar is deleted.
      writeLog(tx, {
        action: 'update',
        entityType: 'wine',
        entityId: id,
        details: changedFields(before, { ...data, cellar: after.cellar }),
      });
      return after;
    });
  }

  addBottles(id: number, { quantity }: AddBottlesInput): Wine {
    return this.database.db.transaction((tx) => {
      this.findRow(tx, id);
      tx.update(wines)
        .set({ bottlesBought: sql`${wines.bottlesBought} + ${quantity}` })
        .where(eq(wines.id, id))
        .run();
      writeLog(tx, {
        action: 'update',
        entityType: 'wine',
        entityId: id,
        details: { addedBottles: quantity },
      });
      return this.find(tx, id);
    });
  }

  remove(id: number): void {
    this.database.db.transaction((tx) => {
      const before = this.findRow(tx, id);
      tx.delete(wines).where(eq(wines.id, id)).run();
      writeLog(tx, {
        action: 'delete',
        entityType: 'wine',
        entityId: id,
        details: { name: before.name, vintage: before.vintage },
      });
    });
  }

  suggestions(): WineSuggestions {
    const db = this.database.db;
    const distinct = (column: SQLiteColumn) =>
      db
        .selectDistinct({ value: column })
        .from(column.table)
        .where(isNotNull(column))
        .orderBy(asc(sql`lower(${column})`))
        .all()
        .map((row) => String(row.value));
    return {
      types: distinct(wines.type),
      appellations: distinct(wines.appellation),
      regions: distinct(wines.region),
      countries: distinct(wines.country),
      producers: distinct(producers.name),
      purchasePlaces: distinct(wines.purchasePlace),
    };
  }

  private findRow(db: Db, id: number) {
    const row = db.select().from(wines).where(eq(wines.id, id)).get();
    if (!row) throw new NotFoundException('Ce vin n’existe pas ou a été supprimé');
    return row;
  }

  private find(db: Db, id: number): Wine {
    const row = selectWines(db).where(eq(wines.id, id)).get();
    if (!row) throw new NotFoundException('Ce vin n’existe pas ou a été supprimé');
    return toWine(row);
  }
}

export function assertWineExists(db: Db, wineId: number): void {
  const wine = db.select({ id: wines.id }).from(wines).where(eq(wines.id, wineId)).get();
  if (!wine) throw new NotFoundException('Ce vin n’existe pas ou a été supprimé');
}

/** Throws if the wine does not have enough bottles left. */
export function assertBottlesLeft(db: Db, wineId: number, bottles: number): void {
  const wine = db
    .select({ bought: wines.bottlesBought, drunk: wines.bottlesDrunk })
    .from(wines)
    .where(eq(wines.id, wineId))
    .get();
  if (!wine) throw new NotFoundException('Ce vin n’existe pas ou a été supprimé');
  const left = wine.bought - wine.drunk;
  if (bottles > left) {
    throw new BadRequestException(
      left === 0
        ? 'Il ne reste plus de bouteille de ce vin'
        : `Il ne reste que ${left} bouteille${left > 1 ? 's' : ''} de ce vin`,
    );
  }
}
