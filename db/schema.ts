import { integer, sqliteTable } from "drizzle-orm/sqlite-core";
export const quota = sqliteTable("quota", {
  day: integer().primaryKey(),
  used: integer().notNull(),
});
