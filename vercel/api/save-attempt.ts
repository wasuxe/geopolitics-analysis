import { z } from "zod";
import { getDb } from "./_lib/db.js";
import { handle, parseBody, requireMethod, requireUserId, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import * as schema from "./_lib/schema.js";

const bodySchema = z.object({
  kind: z.string().trim().min(1).max(60),
  score: z.number().int().min(0).max(100),
  total: z.number().int().min(1).max(100),
  durationSec: z.number().int().min(0).max(7200),
});

// POST /api/save-attempt — saves a completed test attempt.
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
  await handle(res, async () => {
    const db = getDb();
    const [row] = await db.insert(schema.testAttempts)
      .values({ userId, kind: args.kind, score: args.score, total: args.total, durationSec: args.durationSec })
      .returning();
    if (!row) throw new Error("Could not save attempt.");
    res.status(200).json({ id: row.id, percent: Math.round((args.score / args.total) * 100) });
  });
}
