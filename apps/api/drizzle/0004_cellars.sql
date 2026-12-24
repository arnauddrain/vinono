CREATE TABLE `cellars` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cellars_name_unique` ON `cellars` (`name`);--> statement-breakpoint
INSERT INTO `cellars` (`name`) SELECT DISTINCT `cellar` FROM `wines` WHERE `cellar` IS NOT NULL ORDER BY `cellar`;
