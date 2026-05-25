import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";

export const verbsTable = pgTable("verbs", {
  id: serial("id").primaryKey(),
  infinitivePlain: text("infinitive_plain").notNull(),
  infinitive: text("infinitive").notNull(),
  root: text("root").notNull(),
  meaning: text("meaning").notNull(),
  binyan: text("binyan").notNull(),

  activePresentMs: text("active_present_ms"),
  activePresentFs: text("active_present_fs"),
  activePresentMp: text("active_present_mp"),
  activePresentFp: text("active_present_fp"),

  activePast1s: text("active_past_1s"),
  activePast1p: text("active_past_1p"),
  activePast2ms: text("active_past_2ms"),
  activePast2fs: text("active_past_2fs"),
  activePast2mp: text("active_past_2mp"),
  activePast2fp: text("active_past_2fp"),
  activePast3ms: text("active_past_3ms"),
  activePast3fs: text("active_past_3fs"),
  activePast3p: text("active_past_3p"),

  activeFuture1s: text("active_future_1s"),
  activeFuture1p: text("active_future_1p"),
  activeFuture2ms: text("active_future_2ms"),
  activeFuture2fs: text("active_future_2fs"),
  activeFuture2mp: text("active_future_2mp"),
  activeFuture2fp: text("active_future_2fp"),
  activeFuture3ms: text("active_future_3ms"),
  activeFuture3fs: text("active_future_3fs"),
  activeFuture3mp: text("active_future_3mp"),
  activeFuture3fp: text("active_future_3fp"),

  imperativeMs: text("imperative_ms"),
  imperativeFs: text("imperative_fs"),
  imperativeMp: text("imperative_mp"),
  imperativeFp: text("imperative_fp"),

  passivePresentMs: text("passive_present_ms"),
  passivePresentFs: text("passive_present_fs"),
  passivePresentMp: text("passive_present_mp"),
  passivePresentFp: text("passive_present_fp"),

  passivePast1s: text("passive_past_1s"),
  passivePast1p: text("passive_past_1p"),
  passivePast2ms: text("passive_past_2ms"),
  passivePast2fs: text("passive_past_2fs"),
  passivePast2mp: text("passive_past_2mp"),
  passivePast2fp: text("passive_past_2fp"),
  passivePast3ms: text("passive_past_3ms"),
  passivePast3fs: text("passive_past_3fs"),
  passivePast3p: text("passive_past_3p"),

  passiveFuture1s: text("passive_future_1s"),
  passiveFuture1p: text("passive_future_1p"),
  passiveFuture2ms: text("passive_future_2ms"),
  passiveFuture2fs: text("passive_future_2fs"),
  passiveFuture2mp: text("passive_future_2mp"),
  passiveFuture2fp: text("passive_future_2fp"),
  passiveFuture3ms: text("passive_future_3ms"),
  passiveFuture3fs: text("passive_future_3fs"),
  passiveFuture3mp: text("passive_future_3mp"),
  passiveFuture3fp: text("passive_future_3fp"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Verb = typeof verbsTable.$inferSelect;
export type InsertVerb = typeof verbsTable.$inferInsert;
