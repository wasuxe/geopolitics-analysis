import { eq } from "drizzle-orm";
import { getDb } from "./_lib/db.js";
import { handle, requireMethod, requireUserId, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import * as schema from "./_lib/schema.js";

// POST /api/reset-progress — clears ONLY the caller's own mastery,
// attempts, mistakes and opinions.
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireMethod(req, res, "POST")) return;
  const userId = requireUserId(req, res);
  if (!userId) return;
  await handle(res, async () => {
    const db = getDb();
    await db.delete(schema.countryMastery).where(eq(schema.countryMastery.userId, userId));
    await db.delete(schema.testAttempts).where(eq(schema.testAttempts.userId, userId));
    await db.delete(schema.mistakes).where(eq(schema.mistakes.userId, userId));
    await db.delete(schema.opinions).where(eq(schema.opinions.userId, userId));
    res.status(200).json({ ok: true });
  });
}
