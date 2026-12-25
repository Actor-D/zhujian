import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
export const quota = sqliteTable("quota", {
  day: integer().primaryKey(),
  used: integer().notNull(),
});
/** 按访问者分日计数。只存当天加盐后的 IP 摘要，不存原始 IP。 */
export const visitorQuota = sqliteTable(
  "visitor_quota",
  {
    day: integer().notNull(),
    visitor: text().notNull(),
    used: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.visitor] })],
);
