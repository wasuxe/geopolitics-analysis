import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "./_lib/db.js";
import { handle, parseBody, requireMethod, requireUserId, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import * as schema from "./_lib/schema.js";

const bodySchema = z.object({ id: z.number().int().positive(), resolved: z.boolean() });

// POST /api/resolve-mistake — marks a mistake entry resolved, or reopens it.
// Scoped to the caller's user id so nobody can touch another aspirant's rows.
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireMethod(req, res, "POST")) return;
  const userId = requireUserId(req, res);
  if (!userId) return;
  const args = parseBody(req, res, bodySchema);
  if (!args) return;
  await handle(res, async () => {
    const db = getDb();
    await db.update(schema.mistakes)
      .set({ resolved: args.resolved })
      .where(and(eq(schema.mistakes.id, args.id), eq(schema.mistakes.userId, userId)));
    res.status(200).json({ ok: true });
  });
}
