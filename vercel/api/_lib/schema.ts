import { boolean, integer, pgTable, primaryKey, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

// Postgres port of the original SQLite schema, plus a user_id on every
// table: identity is an anonymous per-browser UUID (see src/api.ts), so
// each aspirant's rows are scoped to their own id. Real accounts can later
// replace the anonymous id without changing these tables' shape.

export const countryMastery = pgTable(
  "country_mastery",
  {
    userId: text("user_id").notNull(),
    cca3: text("cca3").notNull(),
    state: text("state", { enum: ["seen", "tested", "mastered"] }).notNull(),
    correct: integer("correct").notNull().default(0),
    wrong: integer("wrong").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.cca3] })],
);

export const testAttempts = pgTable(
  "test_attempts",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    kind: text("kind").notNull(),
    score: integer("score").notNull(),
    total: integer("total").notNull(),
    durationSec: integer("duration_sec").notNull().default(0),
    // Client-generated idempotency key: a retried save of the same test
    // result must not duplicate the attempt or its mistake-notebook rows.
    // Scoped per user (anonymous ids are per browser).
    clientRef: text("client_ref"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("test_attempts_user_client_ref_idx").on(t.userId, t.clientRef)],
);

export const opinions = pgTable("opinions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  promptId: text("prompt_id").notNull(),
  cca3: text("cca3"),
  prompt: text("prompt").notNull(),
  body: text("body").notNull(),
  wordCount: integer("word_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mistakes = pgTable("mistakes", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  kind: text("kind").notNull(),
  cca3: text("cca3"),
  prompt: text("prompt").notNull(),
  correctAnswer: text("correct_answer").notNull(),
  userAnswer: text("user_answer").notNull(),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
