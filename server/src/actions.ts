import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

// All 195 countries are Deep after Stages 2-3; mastery is tracked for any
// valid ISO cca3 code. Existing Stage 1 rows are preserved untouched.
const CODE = /^[A-Z]{3}$/;

const masteryRow = z.object({
  cca3: z.string(), state: z.enum(["seen", "tested", "mastered"]),
  correct: z.number(), wrong: z.number(),
});

async function upsertAnswer(ctx: Ctx, cca3: string, correct: boolean) {
  const db = ctx.db<typeof schema>();
  const [existing] = await db.select().from(schema.countryMastery).where(eq(schema.countryMastery.cca3, cca3));
  const c = (existing?.correct ?? 0) + (correct ? 1 : 0);
  const w = (existing?.wrong ?? 0) + (correct ? 0 : 1);
  const state = c >= 3 && c / (c + w) >= 0.75 ? "mastered" as const : "tested" as const;
  if (existing) {
    await db.update(schema.countryMastery).set({ state, correct: c, wrong: w, updatedAt: new Date() }).where(eq(schema.countryMastery.cca3, cca3));
  } else {
    await db.insert(schema.countryMastery).values({ cca3, state, correct: c, wrong: w });
  }
}

export const Actions = {
  getProgress: defineAction({
    description: "Returns saved mastery for all countries, recent test attempts, the mistake notebook and saved daily opinions.",
    request: z.object({}),
    response: z.object({
      mastery: z.array(masteryRow),
      attempts: z.array(z.object({ id: z.number(), kind: z.string(), score: z.number(), total: z.number(), durationSec: z.number(), clientRef: z.string().nullable(), createdAt: z.string() })),
      mistakes: z.array(z.object({ id: z.number(), kind: z.string(), cca3: z.string().nullable(), prompt: z.string(), correctAnswer: z.string(), userAnswer: z.string(), resolved: z.boolean(), createdAt: z.string() })),
      opinions: z.array(z.object({ id: z.number(), promptId: z.string(), cca3: z.string().nullable(), prompt: z.string(), body: z.string(), wordCount: z.number(), createdAt: z.string() })),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const mastery = await db.select().from(schema.countryMastery);
      const attempts = await db.select().from(schema.testAttempts).orderBy(desc(schema.testAttempts.id)).limit(60);
      const mistakes = await db.select().from(schema.mistakes).orderBy(desc(schema.mistakes.id)).limit(200);
      const opinions = await db.select().from(schema.opinions).orderBy(desc(schema.opinions.id)).limit(60);
      return {
        mastery: mastery.map((m) => ({ cca3: m.cca3, state: m.state, correct: m.correct, wrong: m.wrong })),
        attempts: attempts.map((a) => ({ id: a.id, kind: a.kind, score: a.score, total: a.total, durationSec: a.durationSec, clientRef: a.clientRef, createdAt: a.createdAt.toISOString() })),
        mistakes: mistakes.map((m) => ({ id: m.id, kind: m.kind, cca3: m.cca3, prompt: m.prompt, correctAnswer: m.correctAnswer, userAnswer: m.userAnswer, resolved: m.resolved === 1, createdAt: m.createdAt.toISOString() })),
        opinions: opinions.map((o) => ({ id: o.id, promptId: o.promptId, cca3: o.cca3, prompt: o.prompt, body: o.body, wordCount: o.wordCount, createdAt: o.createdAt.toISOString() })),
      };
    },
  }),

  markSeen: defineAction({
    description: "Marks a country as seen when its card is opened (does not downgrade tested/mastered).",
    request: z.object({ cca3: z.string().length(3) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      if (!CODE.test(args.cca3)) return { ok: false };
      const db = ctx.db<typeof schema>();
      const [existing] = await db.select().from(schema.countryMastery).where(eq(schema.countryMastery.cca3, args.cca3));
      if (!existing) {
        await db.insert(schema.countryMastery).values({ cca3: args.cca3, state: "seen", correct: 0, wrong: 0 });
        ctx.invalidateQueries();
      }
      return { ok: true };
    },
  }),

  recordAnswers: defineAction({
    description: "Records a batch of practice/test/PYQ answers: updates per-country mastery and saves wrong answers to the mistake notebook.",
    request: z.object({
      kind: z.enum(["blank-map", "stage-test", "pyq", "world-final", "daily-test", "revision"]),
      answers: z.array(z.object({
        cca3: z.string().length(3).nullable(),
        correct: z.boolean(),
        prompt: z.string().max(600),
        correctAnswer: z.string().max(300),
        userAnswer: z.string().max(300),
      })).min(1).max(60),
    }),
    response: z.object({ recorded: z.number(), mistakesSaved: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      let mistakesSaved = 0;
      for (const a of args.answers) {
        const valid = a.cca3 !== null && CODE.test(a.cca3);
        if (valid && a.cca3) await upsertAnswer(ctx, a.cca3, a.correct);
        if (!a.correct) {
          await db.insert(schema.mistakes).values({
            kind: args.kind, cca3: valid ? a.cca3 : null,
            prompt: a.prompt, correctAnswer: a.correctAnswer, userAnswer: a.userAnswer,
          });
          mistakesSaved++;
        }
      }
      ctx.invalidateQueries();
      return { recorded: args.answers.length, mistakesSaved };
    },
  }),

  saveAttempt: defineAction({
    description: "Saves a completed test attempt (continent stage test, blank-map, daily revision or World Final) with score and duration.",
    request: z.object({
      kind: z.string().trim().min(1).max(60),
      score: z.number().int().min(0).max(100),
      total: z.number().int().min(1).max(100),
      durationSec: z.number().int().min(0).max(7200),
    }),
    response: z.object({ id: z.number(), percent: z.number() }),
    async handler(ctx, args) {
      if (args.score > args.total) throw new Error("Score cannot exceed total questions.");
      const db = ctx.db<typeof schema>();
      const [row] = await db.insert(schema.testAttempts)
        .values({ kind: args.kind, score: args.score, total: args.total, durationSec: args.durationSec })
        .returning();
      if (!row) throw new Error("Could not save attempt.");
      ctx.invalidateQueries();
      return { id: row.id, percent: Math.round((args.score / args.total) * 100) };
    },
  }),

  // One-call save for a finished test / blank-map round / single PYQ or
  // practice answer: answers (mastery + mistake notebook) AND the test
  // attempt land together, so a failure can never leave a score without
  // its mistakes (or vice versa). Idempotent on clientRef: retrying the
  // same submission returns the existing attempt without duplicating rows.
  saveTestResult: defineAction({
    description: "Saves a finished test or practice round in one call: per-country mastery, wrong answers to the mistake notebook, and the attempt in test history. Safe to retry with the same clientRef.",
    request: z.object({
      clientRef: z.string().trim().min(8).max(80),
      kind: z.enum(["blank-map", "stage-test", "pyq", "world-final", "daily-test", "revision"]),
      attemptKind: z.string().trim().min(1).max(60).nullable(),
      score: z.number().int().min(0).max(100),
      total: z.number().int().min(1).max(100),
      durationSec: z.number().int().min(0).max(7200),
      answers: z.array(z.object({
        cca3: z.string().length(3).nullable(),
        correct: z.boolean(),
        prompt: z.string().max(600),
        correctAnswer: z.string().max(300),
        userAnswer: z.string().max(300),
      })).max(60),
    }),
    response: z.object({ attemptId: z.number().nullable(), mistakesSaved: z.number(), duplicate: z.boolean() }),
    async handler(ctx, args) {
      if (args.score > args.total) throw new Error("Score cannot exceed total questions.");
      if (args.answers.length === 0 && !args.attemptKind) throw new Error("Nothing to save.");
      const db = ctx.db<typeof schema>();
      if (args.attemptKind) {
        const [existing] = await db.select().from(schema.testAttempts)
          .where(eq(schema.testAttempts.clientRef, args.clientRef));
        if (existing) return { attemptId: existing.id, mistakesSaved: 0, duplicate: true };
      }
      let mistakesSaved = 0;
      for (const a of args.answers) {
        const valid = a.cca3 !== null && CODE.test(a.cca3);
        if (valid && a.cca3) await upsertAnswer(ctx, a.cca3, a.correct);
        if (!a.correct) {
          await db.insert(schema.mistakes).values({
            kind: args.kind, cca3: valid ? a.cca3 : null,
            prompt: a.prompt, correctAnswer: a.correctAnswer, userAnswer: a.userAnswer,
          });
          mistakesSaved++;
        }
      }
      let attemptId: number | null = null;
      if (args.attemptKind) {
        const [row] = await db.insert(schema.testAttempts)
          .values({ kind: args.attemptKind, score: args.score, total: args.total, durationSec: args.durationSec, clientRef: args.clientRef })
          .returning();
        attemptId = row?.id ?? null;
      }
      ctx.invalidateQueries();
      return { attemptId, mistakesSaved, duplicate: false };
    },
  }),

  saveOpinion: defineAction({
    description: "Saves a daily opinion / Mains-practice answer so it persists across reloads.",
    request: z.object({
      promptId: z.string().trim().min(1).max(80),
      cca3: z.string().length(3).nullable(),
      prompt: z.string().trim().min(1).max(600),
      body: z.string().trim().min(20).max(6000),
    }),
    response: z.object({ id: z.number(), wordCount: z.number() }),
    async handler(ctx, args) {
      const wordCount = args.body.split(/\s+/).filter(Boolean).length;
      const db = ctx.db<typeof schema>();
      const [row] = await db.insert(schema.opinions)
        .values({ promptId: args.promptId, cca3: args.cca3 && CODE.test(args.cca3) ? args.cca3 : null, prompt: args.prompt, body: args.body, wordCount })
        .returning();
      if (!row) throw new Error("Could not save your answer.");
      ctx.invalidateQueries();
      return { id: row.id, wordCount };
    },
  }),

  resolveMistake: defineAction({
    description: "Marks a mistake-notebook entry as revised/resolved, or reopens it.",
    request: z.object({ id: z.number().int().positive(), resolved: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.update(schema.mistakes).set({ resolved: args.resolved ? 1 : 0 }).where(eq(schema.mistakes.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  resetProgress: defineAction({
    description: "Clears all saved mastery, attempts, mistakes and opinions so the user can start fresh.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.countryMastery);
      await db.delete(schema.testAttempts);
      await db.delete(schema.mistakes);
      await db.delete(schema.opinions);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
