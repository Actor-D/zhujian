CREATE TABLE `visitor_quota` (
	`day` integer NOT NULL,
	`visitor` text NOT NULL,
	`used` integer NOT NULL,
	PRIMARY KEY(`day`, `visitor`)
);
