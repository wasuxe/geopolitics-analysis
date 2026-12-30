import { desc, eq } from "drizzle-orm";
import { getDb } from "./_lib/db.js";
import { handle, requireMethod, requireUserId, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import * as schema from "./_lib/schema.js";

// GET /api/progress — saved mastery, recent attempts, mistake notebook,
// saved daily opinions, scoped to the caller's anonymous user id.
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireMethod(req, res, "GET")) return;
  const userId = requireUserId(req, res);
  if (!userId) return;
  await handle(res, async () => {
    const db = getDb();
    const mastery = await db.select().from(schema.countryMastery).where(eq(schema.countryMastery.userId, userId));
    const attempts = await db
      .select().from(schema.testAttempts)
      .where(eq(schema.testAttempts.userId, userId))
      .orderBy(desc(schema.testAttempts.id)).limit(60);
    const mistakes = await db
      .select().from(schema.mistakes)
      .where(eq(schema.mistakes.userId, userId))
      .orderBy(desc(schema.mistakes.id)).limit(200);
    const opinions = await db
      .select().from(schema.opinions)
      .where(eq(schema.opinions.userId, userId))
      .orderBy(desc(schema.opinions.id)).limit(60);
    res.status(200).json({
      mastery: mastery.map((m) => ({ cca3: m.cca3, state: m.state, correct: m.correct, wrong: m.wrong })),
      attempts: attempts.map((a) => ({
        id: a.id, kind: a.kind, score: a.score, total: a.total,
        durationSec: a.durationSec, clientRef: a.clientRef, createdAt: a.createdAt.toISOString(),
      })),
      mistakes: mistakes.map((m) => ({
        id: m.id, kind: m.kind, cca3: m.cca3, prompt: m.prompt,
        correctAnswer: m.correctAnswer, userAnswer: m.userAnswer,
        resolved: m.resolved, createdAt: m.createdAt.toISOString(),
      })),
      opinions: opinions.map((o) => ({
        id: o.id, promptId: o.promptId, cca3: o.cca3, prompt: o.prompt,
        body: o.body, wordCount: o.wordCount, createdAt: o.createdAt.toISOString(),
      })),
    });
  });
}
