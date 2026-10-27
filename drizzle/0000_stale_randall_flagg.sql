CREATE TABLE `review_attempts` (
	`user_id` text NOT NULL,
	`attempt_id` text NOT NULL,
	`item_id` text NOT NULL,
	`reviewed_at` text NOT NULL,
	`recalled` integer NOT NULL,
	`hint_used` integer NOT NULL,
	`revealed` integer NOT NULL,
	`rating` text NOT NULL,
	`play_style` text NOT NULL,
	`answer_json` text NOT NULL,
	`before_json` text NOT NULL,
	`after_json` text NOT NULL,
	`response_json` text NOT NULL,
	`payload_hash` text NOT NULL,
	`previous_version` integer NOT NULL,
	`algorithm` text NOT NULL,
	PRIMARY KEY(`user_id`, `attempt_id`)
);
--> statement-breakpoint
CREATE INDEX `review_attempts_user_time` ON `review_attempts` (`user_id`,`reviewed_at`);--> statement-breakpoint
CREATE TABLE `review_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`preferences_json` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `review_states` (
	`user_id` text NOT NULL,
	`item_id` text NOT NULL,
	`entity_id` text NOT NULL,
	`challenge` text NOT NULL,
	`card_json` text NOT NULL,
	`due` text NOT NULL,
	`version` integer NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `item_id`)
);
--> statement-breakpoint
CREATE INDEX `review_states_user_due` ON `review_states` (`user_id`,`due`);