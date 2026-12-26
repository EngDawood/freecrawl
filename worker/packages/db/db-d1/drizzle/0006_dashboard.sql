CREATE TABLE `app_session` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tool_usage` (
	`day` text NOT NULL,
	`client_id` text NOT NULL,
	`tool` text NOT NULL,
	`ok` integer NOT NULL,
	`errors` integer NOT NULL,
	PRIMARY KEY(`day`, `client_id`, `tool`)
);
--> statement-breakpoint
ALTER TABLE `api_key` ADD `key_sealed` text;