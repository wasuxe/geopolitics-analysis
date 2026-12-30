import { getSql } from "./_lib/db.js";
import { handle, header, requireMethod, type ApiRequest, type ApiResponse } from "./_lib/http.js";

// POST /api/setup — one-time (idempotent) table creation.
// Guarded by the SETUP_SECRET environment variable: send it as the
// `x-setup-secret` header. If SETUP_SECRET is not set, setup is disabled.
// Safe to run more than once; existing data is never dropped.

const DDL = [
  `CREATE TABLE IF NOT EXISTS country_mastery (
     user_id TEXT NOT NULL,
     cca3 TEXT NOT NULL,
     state TEXT NOT NULL CHECK (state IN ('seen', 'tested', 'mastered')),
     correct INTEGER NOT NULL DEFAULT 0,
     wrong INTEGER NOT NULL DEFAULT 0,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (user_id, cca3)
   )`,
  `CREATE TABLE IF NOT EXISTS test_attempts (
     id SERIAL PRIMARY KEY,
     user_id TEXT NOT NULL,
     kind TEXT NOT NULL,
     score INTEGER NOT NULL,
     total INTEGER NOT NULL,
     duration_sec INTEGER NOT NULL DEFAULT 0,
     client_ref TEXT,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  // Existing databases (created before client_ref): add the column and
  // the per-user idempotency index. Both are no-ops when already present.
  `ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS client_ref TEXT`,
  `CREATE UNIQUE INDEX IF NOT EXISTS test_attempts_user_client_ref_idx ON test_attempts (user_id, client_ref)`,
  `CREATE TABLE IF NOT EXISTS opinions (
     id SERIAL PRIMARY KEY,
     user_id TEXT NOT NULL,
     prompt_id TEXT NOT NULL,
     cca3 TEXT,
     prompt TEXT NOT NULL,
     body TEXT NOT NULL,
     word_count INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS mistakes (
     id SERIAL PRIMARY KEY,
     user_id TEXT NOT NULL,
     kind TEXT NOT NULL,
     cca3 TEXT,
     prompt TEXT NOT NULL,
     correct_answer TEXT NOT NULL,
     user_answer TEXT NOT NULL,
     resolved BOOLEAN NOT NULL DEFAULT false,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS test_attempts_user_idx ON test_attempts (user_id, id DESC)`,
  `CREATE INDEX IF NOT EXISTS opinions_user_idx ON opinions (user_id, id DESC)`,
  `CREATE INDEX IF NOT EXISTS mistakes_user_idx ON mistakes (user_id, id DESC)`,
];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireMethod(req, res, "POST")) return;
  const secret = process.env.SETUP_SECRET;
  if (!secret) {
    res.status(503).json({
      error: "SETUP_SECRET is not set, so /api/setup is disabled. Set it in Vercel → Project Settings → Environment Variables, redeploy, then retry. See README-VERCEL.md.",
    });
    return;
  }
  if (header(req, "x-setup-secret") !== secret) {
    res.status(401).json({ error: "Wrong or missing x-setup-secret header." });
    return;
  }
  await handle(res, async () => {
    const sql = getSql();
    for (const statement of DDL) {
      await sql.query(statement);
    }
    res.status(200).json({ ok: true, tables: ["country_mastery", "test_attempts", "opinions", "mistakes"] });
  });
}
