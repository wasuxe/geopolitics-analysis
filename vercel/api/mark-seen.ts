import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "./_lib/db.js";
import { handle, parseBody, requireMethod, requireUserId, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import { CODE } from "./_lib/progress.js";
import * as schema from "./_lib/schema.js";

const bodySchema = z.object({ cca3: z.string().length(3) });

// POST /api/mark-seen — marks a country seen (never downgrades tested/mastered).
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireMethod(req, res, "POST")) return;
  const userId = requireUserId(req, res);
  if (!userId) return;
  const args = parseBody(req, res, bodySchema);
  if (!args) return;
  await handle(res, async () => {
    if (!CODE.test(args.cca3)) {
      res.status(200).json({ ok: false });
      return;
    }
    const db = getDb();
    const [existing] = await db
      .select().from(schema.countryMastery)
      .where(and(eq(schema.countryMastery.userId, userId), eq(schema.countryMastery.cca3, args.cca3)));
    if (!existing) {
      await db.insert(schema.countryMastery).values({ userId, cca3: args.cca3, state: "seen", correct: 0, wrong: 0 });
    }
    res.status(200).json({ ok: true });
  });
}
