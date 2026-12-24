import { Injectable } from '@nestjs/common';
import type { Log, LogEntityType, LogPage, LogQuery } from '@vinono/shared';
import { and, asc, count, desc, eq, getTableColumns, sql } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service.js';
import { logs, producers, tastings, wines } from '../database/schema.js';

const PAGE_SIZE = 100;

@Injectable()
export class LogsService {
  constructor(private readonly database: DatabaseService) {}

  list({ page, order, action, entityType }: LogQuery): LogPage {
    const db = this.database.db;
    const where = and(
      action && eq(logs.action, action),
      entityType && eq(logs.entityType, entityType),
    );
    const total = db.select({ total: count() }).from(logs).where(where).get()?.total ?? 0;

    // A tasting is named after its wine; once deleted, the wine id is only in the details.
    const wineId = sql`case ${logs.entityType}
      when 'wine' then ${logs.entityId}
      when 'tasting' then coalesce(${tastings.wineId}, json_extract(${logs.details}, '$.wineId'))
    end`;
    const rows = db
      .select({
        ...getTableColumns(logs),
        wineName: wines.name,
        wineVintage: wines.vintage,
        producerName: producers.name,
      })
      .from(logs)
      .leftJoin(tastings, and(eq(logs.entityType, 'tasting'), eq(tastings.id, logs.entityId)))
      .leftJoin(wines, eq(wines.id, wineId))
      .leftJoin(producers, and(eq(logs.entityType, 'producer'), eq(producers.id, logs.entityId)))
      .where(where)
      // Ids grow with time, and the primary key makes this order free.
      .orderBy(order === 'desc' ? desc(logs.id) : asc(logs.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE)
      .all();

    return {
      logs: rows.map(({ wineName, wineVintage, producerName, ...row }): Log => {
        const details = row.details as Log['details'];
        // Deleted records are no longer in their table: use the name kept in the log.
        const kept = typeof details?.name === 'string' ? details.name : null;
        const keptVintage = typeof details?.vintage === 'number' ? details.vintage : null;
        return {
          ...row,
          entityType: row.entityType as LogEntityType,
          createdAt: row.createdAt.toISOString(),
          details,
          name: wineName ?? producerName ?? kept,
          vintage: wineName === null ? keptVintage : wineVintage,
        };
      }),
      total,
      pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  }
}
