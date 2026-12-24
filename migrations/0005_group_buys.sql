CREATE TABLE `group_buys` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`opens_at` integer NOT NULL,
	`closes_at` integer NOT NULL,
	`ships_on` text NOT NULL,
	`customer_limit` integer,
	`total_limit` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "group_buys_period_check" CHECK("group_buys"."closes_at" > "group_buys"."opens_at"),
	CONSTRAINT "group_buys_limit_check" CHECK(coalesce("group_buys"."customer_limit", 1) > 0 AND coalesce("group_buys"."total_limit", 1) > 0)
);
--> statement-breakpoint
CREATE INDEX `group_buys_product_idx` ON `group_buys` (`product_id`,`deleted_at`,`closes_at`);--> statement-breakpoint
CREATE INDEX `group_buys_period_idx` ON `group_buys` (`deleted_at`,`closes_at`,`opens_at`);--> statement-breakpoint
CREATE TABLE `open_alerts` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`customer_id` text NOT NULL,
	`phone` text NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`last_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`customer_id`) REFERENCES `app_auth__user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `open_alerts_customer_uq` ON `open_alerts` (`product_id`,`customer_id`);--> statement-breakpoint
CREATE INDEX `open_alerts_status_idx` ON `open_alerts` (`status`,`product_id`);--> statement-breakpoint
CREATE INDEX `open_alerts_mine_idx` ON `open_alerts` (`customer_id`,`status`);--> statement-breakpoint
ALTER TABLE `order_items` ADD `group_buy_id` text REFERENCES group_buys(id);--> statement-breakpoint
CREATE INDEX `order_items_group_buy_idx` ON `order_items` (`group_buy_id`);