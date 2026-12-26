import { and, eq } from "drizzle-orm";
import type { Db } from "./db.js";
import * as schema from "./schema.js";

// All 195 countries are Deep; mastery is tracked for any valid ISO cca3 code.
export const CODE = /^[A-Z]{3}$/;

export async function upsertAnswer(db: Db, userId: string, cca3: string, correct: boolean) {
  const [existing] = await db
    .select()
    .from(schema.countryMastery)
    .where(and(eq(schema.countryMastery.userId, userId), eq(schema.countryMastery.cca3, cca3)));
  const c = (existing?.correct ?? 0) + (correct ? 1 : 0);
  const w = (existing?.wrong ?? 0) + (correct ? 0 : 1);
  const state = c >= 3 && c / (c + w) >= 0.75 ? ("mastered" as const) : ("tested" as const);
  if (existing) {
    await db
      .update(schema.countryMastery)
      .set({ state, correct: c, wrong: w, updatedAt: new Date() })
      .where(and(eq(schema.countryMastery.userId, userId), eq(schema.countryMastery.cca3, cca3)));
  } else {
    await db.insert(schema.countryMastery).values({ userId, cca3, state, correct: c, wrong: w });
  }
}
