import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "./_lib/db.js";
import { handle, parseBody, requireMethod, requireUserId, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import { CODE, upsertAnswer } from "./_lib/progress.js";
import * as schema from "./_lib/schema.js";

const bodySchema = z.object({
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
});

// POST /api/save-test-result — one-call save for a finished test /
// blank-map round / single PYQ or practice answer: answers (mastery +
// mistake notebook) AND the test attempt land together, so a failure can
// never leave a score without its mistakes (or vice versa). Idempotent on
// clientRef (scoped to the caller's anonymous user id): retrying the same
// submission returns the existing attempt without duplicating rows. If
// this call fails, the client keeps the submission on-device and retries.
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireMethod(req, res, "POST")) return;
  const userId = requireUserId(req, res);
  if (!userId) return;
  const args = parseBody(req, res, bodySchema);
  if (!args) return;
  if (args.score > args.total) {
    res.status(400).json({ error: "Score cannot exceed total questions." });
    return;
  }
  if (args.answers.length === 0 && !args.attemptKind) {
    res.status(400).json({ error: "Nothing to save." });
    return;
  }
  await handle(res, async () => {
    const db = getDb();
    if (args.attemptKind) {
      const [existing] = await db.select().from(schema.testAttempts)
        .where(and(eq(schema.testAttempts.userId, userId), eq(schema.testAttempts.clientRef, args.clientRef)));
      if (existing) {
        res.status(200).json({ attemptId: existing.id, mistakesSaved: 0, duplicate: true });
        return;
      }
    }
    let mistakesSaved = 0;
    for (const a of args.answers) {
      const valid = a.cca3 !== null && CODE.test(a.cca3);
      if (valid && a.cca3) await upsertAnswer(db, userId, a.cca3, a.correct);
      if (!a.correct) {
        await db.insert(schema.mistakes).values({
          userId, kind: args.kind, cca3: valid ? a.cca3 : null,
          prompt: a.prompt, correctAnswer: a.correctAnswer, userAnswer: a.userAnswer,
        });
        mistakesSaved++;
      }
    }
    let attemptId: number | null = null;
    if (args.attemptKind) {
      try {
        const [row] = await db.insert(schema.testAttempts)
          .values({ userId, kind: args.attemptKind, score: args.score, total: args.total, durationSec: args.durationSec, clientRef: args.clientRef })
          .returning();
        attemptId = row?.id ?? null;
      } catch (err) {
        // Unique (user_id, client_ref) violation: a concurrent retry won.
        // Report it as the duplicate it is instead of erroring.
        const [existing] = await db.select().from(schema.testAttempts)
          .where(and(eq(schema.testAttempts.userId, userId), eq(schema.testAttempts.clientRef, args.clientRef)));
        if (!existing) throw err;
        res.status(200).json({ attemptId: existing.id, mistakesSaved: 0, duplicate: true });
        return;
      }
    }
    res.status(200).json({ attemptId, mistakesSaved, duplicate: false });
  });
}
