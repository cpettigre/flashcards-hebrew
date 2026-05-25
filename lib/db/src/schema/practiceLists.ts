import { pgTable, text, serial, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";
import { verbsTable } from "./verbs";

export const practiceListsTable = pgTable("practice_lists", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const practiceListItemsTable = pgTable("practice_list_items", {
  id: serial("id").primaryKey(),
  listId: integer("list_id").notNull().references(() => practiceListsTable.id, { onDelete: "cascade" }),
  verbId: integer("verb_id").notNull().references(() => verbsTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique("uq_practice_list_items_list_verb").on(t.listId, t.verbId)]);

export type PracticeList = typeof practiceListsTable.$inferSelect;
export type InsertPracticeList = typeof practiceListsTable.$inferInsert;
export type PracticeListItem = typeof practiceListItemsTable.$inferSelect;
export type InsertPracticeListItem = typeof practiceListItemsTable.$inferInsert;
