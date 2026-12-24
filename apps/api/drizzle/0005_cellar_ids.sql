ALTER TABLE `wines` ADD `cellar_id` integer REFERENCES cellars(id);--> statement-breakpoint
ALTER TABLE `settings` ADD `default_cellar_id` integer REFERENCES cellars(id);--> statement-breakpoint
INSERT OR IGNORE INTO `cellars` (`name`) SELECT DISTINCT `cellar` FROM `wines` WHERE `cellar` IS NOT NULL;--> statement-breakpoint
UPDATE `wines` SET `cellar_id` = (SELECT `id` FROM `cellars` WHERE `name` = `wines`.`cellar`);--> statement-breakpoint
UPDATE `settings` SET `default_cellar_id` = (SELECT `id` FROM `cellars` WHERE `name` = `settings`.`default_cellar`);--> statement-breakpoint
CREATE INDEX `wines_cellar_idx` ON `wines` (`cellar_id`);--> statement-breakpoint
ALTER TABLE `wines` DROP COLUMN `cellar`;--> statement-breakpoint
ALTER TABLE `settings` DROP COLUMN `default_cellar`;
