import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const nowMs = sql`(cast(unixepoch('subsec') * 1000 as integer))`;

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().default(nowMs),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(nowMs)
    .$onUpdate(() => new Date()),
};

export const producers = sqliteTable(
  'producers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    address: text('address'),
    postalCode: text('postal_code'),
    city: text('city'),
    country: text('country'),
    phone: text('phone'),
    email: text('email'),
    website: text('website'),
    remarks: text('remarks'),
    ...timestamps,
  },
  (table) => [uniqueIndex('producers_name_unique').on(sql`lower(${table.name})`)],
);

/** Cellars the user can store wines in. */
export const cellars = sqliteTable('cellars', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  ...timestamps,
});

/** One wine = one purchase line (same wine and vintage bought twice = two wines). */
export const wines = sqliteTable(
  'wines',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    type: text('type'),
    appellation: text('appellation'),
    region: text('region'),
    country: text('country'),
    vintage: integer('vintage'),
    producerId: integer('producer_id').references(() => producers.id, { onDelete: 'set null' }),
    bottlesBought: integer('bottles_bought').notNull().default(0),
    bottlesDrunk: integer('bottles_drunk').notNull().default(0),
    drinkFrom: integer('drink_from'),
    drinkUntil: integer('drink_until'),
    /** ISO date (YYYY-MM-DD). */
    purchaseDate: text('purchase_date'),
    purchasePlace: text('purchase_place'),
    /** Per bottle, in euro cents. */
    purchasePriceCents: integer('purchase_price_cents'),
    /** Current value per bottle, in euro cents. */
    valueCents: integer('value_cents'),
    cellarId: integer('cellar_id').references(() => cellars.id),
    rack: text('rack'),
    shelf: text('shelf'),
    remarks: text('remarks'),
    ...timestamps,
  },
  (table) => [
    check('wines_bottles_check', sql`${table.bottlesDrunk} between 0 and ${table.bottlesBought}`),
    index('wines_producer_idx').on(table.producerId),
    index('wines_cellar_idx').on(table.cellarId),
  ],
);

/** Opened bottles, with their context. Kept when the wine is deleted. */
export const tastings = sqliteTable(
  'tastings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    wineId: integer('wine_id').references(() => wines.id, { onDelete: 'set null' }),
    /** ISO date (YYYY-MM-DD). */
    date: text('date').notNull(),
    bottles: integer('bottles').notNull().default(1),
    /**
     * False for tastings imported from Vin sur Vin: their bottles are already counted in
     * the wine's `bottlesDrunk`, so linking or deleting them never changes the stock.
     */
    affectsStock: integer('affects_stock', { mode: 'boolean' }).notNull().default(true),
    guests: text('guests'),
    occasion: text('occasion'),
    dishes: text('dishes'),
    remarks: text('remarks'),
    ...timestamps,
  },
  (table) => [
    check('tastings_bottles_check', sql`${table.bottles} >= 1`),
    index('tastings_date_idx').on(table.date),
    index('tastings_wine_idx').on(table.wineId),
  ],
);

/** User preferences: a single row (id 1), created on the first change. */
export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey(),
  defaultCellarId: integer('default_cellar_id').references(() => cellars.id),
});

/** Journal of important user actions (creation, edition, deletion…). */
export const logs = sqliteTable(
  'logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().default(nowMs),
    action: text('action', { enum: ['create', 'update', 'delete'] }).notNull(),
    /** Kind of record concerned, e.g. "wine" or "tasting". */
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id'),
    /** Free-form context, e.g. the changed fields. */
    details: text('details', { mode: 'json' }),
  },
  (table) => [index('logs_created_at_idx').on(table.createdAt)],
);
