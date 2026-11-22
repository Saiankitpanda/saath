CREATE TABLE `seeker_subscriptions` (
	`owner_id` text PRIMARY KEY NOT NULL,
	`plan` text NOT NULL,
	`status` text NOT NULL,
	`order_id` text NOT NULL,
	`payment_id` text NOT NULL,
	`current_period_end` text NOT NULL,
	`updated_at` text NOT NULL
);
