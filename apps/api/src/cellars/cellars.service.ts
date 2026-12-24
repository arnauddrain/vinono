import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Cellar, CellarInput } from '@vinono/shared';
import { count, eq, sql } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import { changedFields, writeLog } from '../database/log.js';
import { cellars, settings, wines } from '../database/schema.js';
import type { Db } from '../database/types.js';

@Injectable()
export class CellarsService {
  constructor(private readonly database: DatabaseService) {}

  list(): Cellar[] {
    return this.database.db
      .select({
        id: cellars.id,
        name: cellars.name,
        wines: count(wines.id),
        bottles: sql<number>`coalesce(sum(${wines.bottlesBought} - ${wines.bottlesDrunk}), 0)`,
      })
      .from(cellars)
      .leftJoin(wines, eq(wines.cellarId, cellars.id))
      .groupBy(cellars.id)
      .all()
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  create({ name }: CellarInput): void {
    this.database.db.transaction((tx) => {
      assertNameFree(tx, name);
      const { id } = tx.insert(cellars).values({ name }).returning({ id: cellars.id }).get();
      writeLog(tx, { action: 'create', entityType: 'cellar', entityId: id, details: { name } });
    });
  }

  rename(id: number, { name }: CellarInput): void {
    this.database.db.transaction((tx) => {
      const before = findCellar(tx, id);
      if (name === before.name) return;
      assertNameFree(tx, name, id);
      tx.update(cellars).set({ name }).where(eq(cellars.id, id)).run();
      writeLog(tx, {
        action: 'update',
        entityType: 'cellar',
        entityId: id,
        details: changedFields({ name: before.name }, { name }),
      });
    });
  }

  /** Deletes a cellar. Its wines, if any, must be moved to another one. */
  remove(id: number, moveTo?: number): void {
    this.database.db.transaction((tx) => {
      const { name } = findCellar(tx, id);
      if (moveTo === id) throw new BadRequestException('Choisissez une autre cave');
      const target = moveTo === undefined ? null : findCellar(tx, moveTo);
      const movedWines =
        tx.select({ total: count() }).from(wines).where(eq(wines.cellarId, id)).get()?.total ?? 0;
      if (movedWines > 0 && target === null) {
        throw new BadRequestException(
          'Cette cave contient des vins : choisissez la cave où les déplacer',
        );
      }
      const targetId = target?.id ?? null;
      tx.update(wines).set({ cellarId: targetId }).where(eq(wines.cellarId, id)).run();
      tx.update(settings)
        .set({ defaultCellarId: targetId })
        .where(eq(settings.defaultCellarId, id))
        .run();
      tx.delete(cellars).where(eq(cellars.id, id)).run();
      writeLog(tx, {
        action: 'delete',
        entityType: 'cellar',
        entityId: id,
        details: movedWines > 0 ? { name, movedWines, movedTo: target?.name } : { name },
      });
    });
  }
}

/** Throws a clear message if the cellar does not exist. */
export function findCellar(db: Db, id: number) {
  const cellar = db.select().from(cellars).where(eq(cellars.id, id)).get();
  if (!cellar) throw new NotFoundException('Cette cave n’existe pas ou a été supprimée');
  return cellar;
}

function assertNameFree(db: Db, name: string, exceptId?: number): void {
  // Compared in JS: SQLite's lower() ignores accented letters.
  const key = name.toLocaleLowerCase('fr');
  const taken = db
    .select()
    .from(cellars)
    .all()
    .some((cellar) => cellar.id !== exceptId && cellar.name.toLocaleLowerCase('fr') === key);
  if (taken) throw new BadRequestException('Une cave porte déjà ce nom');
}
