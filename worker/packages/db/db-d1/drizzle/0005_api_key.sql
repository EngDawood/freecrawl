CREATE TABLE `api_key` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text,
	`start` text NOT NULL,
	`key_hash` text NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	`expires_at` text,
	`last_request` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `api_key_key_hash_unique` ON `api_key` (`key_hash`);