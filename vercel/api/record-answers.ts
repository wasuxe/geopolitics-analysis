import { z } from "zod";
import { getDb } from "./_lib/db.js";
import { handle, parseBody, requireMethod, requireUserId, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import { CODE, upsertAnswer } from "./_lib/progress.js";
import * as schema from "./_lib/schema.js";

const bodySchema = z.object({
  kind: z.enum(["blank-map", "stage-test", "pyq", "world-final", "daily-test", "revision"]),
  answers: z.array(z.object({
    cca3: z.string().length(3).nullable(),
    correct: z.boolean(),
    prompt: z.string().max(600),
    correctAnswer: z.string().max(300),
    userAnswer: z.string().max(300),
  })).min(1).max(60),
});

// POST /api/record-answers — updates per-country mastery and saves wrong
// answers to the mistake notebook.
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireMethod(req, res, "POST")) return;
  const userId = requireUserId(req, res);
  if (!userId) return;
  const args = parseBody(req, res, bodySchema);
  if (!args) return;
  await handle(res, async () => {
    const db = getDb();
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
    res.status(200).json({ recorded: args.answers.length, mistakesSaved });
  });
}
