CREATE TABLE `producers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`address` text,
	`postal_code` text,
	`city` text,
	`country` text,
	`phone` text,
	`email` text,
	`website` text,
	`remarks` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `producers_name_unique` ON `producers` (lower("name"));--> statement-breakpoint
CREATE TABLE `tastings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`wine_id` integer,
	`date` text NOT NULL,
	`bottles` integer DEFAULT 1 NOT NULL,
	`guests` text,
	`occasion` text,
	`dishes` text,
	`remarks` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`wine_id`) REFERENCES `wines`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "tastings_bottles_check" CHECK("tastings"."bottles" >= 1)
);
--> statement-breakpoint
CREATE INDEX `tastings_date_idx` ON `tastings` (`date`);--> statement-breakpoint
CREATE INDEX `tastings_wine_idx` ON `tastings` (`wine_id`);--> statement-breakpoint
CREATE TABLE `wines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`type` text,
	`appellation` text,
	`region` text,
	`country` text,
	`vintage` integer,
	`producer_id` integer,
	`bottles_bought` integer DEFAULT 0 NOT NULL,
	`bottles_drunk` integer DEFAULT 0 NOT NULL,
	`drink_from` integer,
	`drink_until` integer,
	`purchase_date` text,
	`purchase_place` text,
	`purchase_price_cents` integer,
	`value_cents` integer,
	`cellar` text,
	`rack` text,
	`shelf` text,
	`remarks` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`producer_id`) REFERENCES `producers`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "wines_bottles_check" CHECK("wines"."bottles_drunk" between 0 and "wines"."bottles_bought")
);
--> statement-breakpoint
CREATE INDEX `wines_producer_idx` ON `wines` (`producer_id`);