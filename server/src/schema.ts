import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const countryMastery = sqliteTable("country_mastery", {
  cca3: text("cca3").primaryKey(),
  state: text("state", { enum: ["seen", "tested", "mastered"] }).notNull(),
  correct: integer("correct").notNull().default(0),
  wrong: integer("wrong").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const testAttempts = sqliteTable("test_attempts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind").notNull(),
  score: integer("score").notNull(),
  total: integer("total").notNull(),
  durationSec: integer("duration_sec").notNull().default(0),
  // Client-generated idempotency key: a retried save of the same test
  // result must not duplicate the attempt or its mistake-notebook rows.
  clientRef: text("client_ref"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const opinions = sqliteTable("opinions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  promptId: text("prompt_id").notNull(),
  cca3: text("cca3"),
  prompt: text("prompt").notNull(),
  body: text("body").notNull(),
  wordCount: integer("word_count").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const mistakes = sqliteTable("mistakes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind").notNull(),
  cca3: text("cca3"),
  prompt: text("prompt").notNull(),
  correctAnswer: text("correct_answer").notNull(),
  userAnswer: text("user_answer").notNull(),
  resolved: integer("resolved").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
