import { pgTable, serial, integer, text, timestamp, unique } from "drizzle-orm/pg-core";
import { verbsTable } from "./verbs";

export const fillInBlankSentencesTable = pgTable("fill_in_blank_sentences", {
  id: serial("id").primaryKey(),
  verbId: integer("verb_id").notNull().references(() => verbsTable.id, { onDelete: "cascade" }),
  conjugationKey: text("conjugation_key").notNull(),
  sentence: text("sentence").notNull(),
  translation: text("translation"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique("uq_fill_in_blank_verb_conj").on(t.verbId, t.conjugationKey)]);

export type FillInBlankSentence = typeof fillInBlankSentencesTable.$inferSelect;
export type InsertFillInBlankSentence = typeof fillInBlankSentencesTable.$inferInsert;
