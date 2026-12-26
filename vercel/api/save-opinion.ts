import { z } from "zod";
import { getDb } from "./_lib/db.js";
import { handle, parseBody, requireMethod, requireUserId, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import { CODE } from "./_lib/progress.js";
import * as schema from "./_lib/schema.js";

const bodySchema = z.object({
  promptId: z.string().trim().min(1).max(80),
  cca3: z.string().length(3).nullable(),
  prompt: z.string().trim().min(1).max(600),
  body: z.string().trim().min(20).max(6000),
});

// POST /api/save-opinion — saves a daily opinion / Mains-practice answer.
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireMethod(req, res, "POST")) return;
  const userId = requireUserId(req, res);
  if (!userId) return;
  const args = parseBody(req, res, bodySchema);
  if (!args) return;
  await handle(res, async () => {
    const wordCount = args.body.split(/\s+/).filter(Boolean).length;
    const db = getDb();
    const [row] = await db.insert(schema.opinions)
      .values({
        userId, promptId: args.promptId,
        cca3: args.cca3 && CODE.test(args.cca3) ? args.cca3 : null,
        prompt: args.prompt, body: args.body, wordCount,
      })
      .returning();
    if (!row) throw new Error("Could not save your answer.");
    res.status(200).json({ id: row.id, wordCount });
  });
}
