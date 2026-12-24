import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

// Stage 1 mastery is tracked for the 54 African countries (deep layer).
const AFRICA = new Set(["DZA","AGO","BEN","BWA","BFA","BDI","CMR","CPV","CAF","TCD","COM","COG","COD","DJI","EGY","GNQ","ERI","SWZ","ETH","GAB","GMB","GHA","GIN","GNB","CIV","KEN","LSO","LBR","LBY","MDG","MWI","MLI","MRT","MUS","MAR","MOZ","NAM","NER","NGA","RWA","SEN","SYC","SLE","SOM","ZAF","SSD","SDN","STP","TZA","TGO","TUN","UGA","ZMB","ZWE"]);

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
    description: "Returns saved Africa mastery, recent test attempts and the mistake notebook.",
    request: z.object({}),
    response: z.object({
      mastery: z.array(masteryRow),
      attempts: z.array(z.object({ id: z.number(), kind: z.string(), score: z.number(), total: z.number(), durationSec: z.number(), createdAt: z.string() })),
      mistakes: z.array(z.object({ id: z.number(), kind: z.string(), cca3: z.string().nullable(), prompt: z.string(), correctAnswer: z.string(), userAnswer: z.string(), resolved: z.boolean(), createdAt: z.string() })),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const mastery = await db.select().from(schema.countryMastery);
      const attempts = await db.select().from(schema.testAttempts).orderBy(desc(schema.testAttempts.id)).limit(30);
      const mistakes = await db.select().from(schema.mistakes).orderBy(desc(schema.mistakes.id)).limit(100);
      return {
        mastery: mastery.map((m) => ({ cca3: m.cca3, state: m.state, correct: m.correct, wrong: m.wrong })),
        attempts: attempts.map((a) => ({ id: a.id, kind: a.kind, score: a.score, total: a.total, durationSec: a.durationSec, createdAt: a.createdAt.toISOString() })),
        mistakes: mistakes.map((m) => ({ id: m.id, kind: m.kind, cca3: m.cca3, prompt: m.prompt, correctAnswer: m.correctAnswer, userAnswer: m.userAnswer, resolved: m.resolved === 1, createdAt: m.createdAt.toISOString() })),
      };
    },
  }),

  markSeen: defineAction({
    description: "Marks an African country as seen when its card is opened (does not downgrade tested/mastered).",
    request: z.object({ cca3: z.string().length(3) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      if (!AFRICA.has(args.cca3)) return { ok: false };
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
      kind: z.enum(["blank-map", "stage-test", "pyq"]),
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
        if (a.cca3 && AFRICA.has(a.cca3)) await upsertAnswer(ctx, a.cca3, a.correct);
        if (!a.correct) {
          await db.insert(schema.mistakes).values({
            kind: args.kind, cca3: a.cca3 && AFRICA.has(a.cca3) ? a.cca3 : null,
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
    description: "Saves a completed stage-test or blank-map attempt with score and duration.",
    request: z.object({
      kind: z.enum(["stage-test", "blank-map"]),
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
    description: "Clears all saved mastery, attempts and mistakes so the user can start Stage 1 fresh.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.countryMastery);
      await db.delete(schema.testAttempts);
      await db.delete(schema.mistakes);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
