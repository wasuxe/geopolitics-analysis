# Geopolitics Analysis on Vercel — deployment guide

This folder is the full-backend Vercel port of the UPSC World Geography site:
Vite + React frontend, Vercel Serverless Functions in `api/`, and Postgres
(Neon) for every aspirant's progress, mistakes, attempts and opinions.

Why the original code failed on Vercel: it depended on `@hatch/space-sdk`
(a package that exists only inside Muse's runtime, referenced by a local
`file:` path) and on Muse's database/actions runtime. This port removes both:
only public npm packages, plain `fetch` calls to `/api/*`, and standard
Postgres.

## What you need

- A GitHub repo containing this folder's contents (root = this folder).
- A free Vercel account (sign in with GitHub).
- Nothing else — the database comes from Vercel's Marketplace.

## Step 1 — Import the project in Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import the GitHub repo.
2. If this code lives in a subfolder of the repo, set **Root Directory** to
   that folder. If the repo root *is* this folder, leave it as is.
3. Framework preset should auto-detect **Vite**. Build command
   `npm run build` and output directory `dist` are already set in
   `vercel.json` — don't change them.
4. Don't deploy yet (or deploy and redeploy later — the site will load, but
   progress saving needs the database from Step 2).

## Step 2 — Add Neon Postgres (sets DATABASE_URL for you)

1. In your Vercel project, open the **Storage** tab.
2. Choose **Create Database → Neon (Postgres)** from the Marketplace and
   follow the prompts (free tier is fine).
3. Connect it to this project. Vercel automatically adds the
   `DATABASE_URL` environment variable. **Never paste the connection string
   into code or chat.**

## Step 3 — Add a SETUP_SECRET

1. Project **Settings → Environment Variables**.
2. Add `SETUP_SECRET` = any long random string you invent
   (e.g. mash the keyboard, 30+ characters). Apply to Production
   (and Preview if you want).
3. This guards the one-time table-creation endpoint so strangers can't run it.

## Step 4 — Deploy, then create the tables (one time)

1. Deploy (Deployments → Redeploy, or push any commit). You get a
   `https://your-project.vercel.app` link.
2. Create the database tables by calling the setup endpoint once, with your
   secret. From a terminal:

   ```bash
   curl -X POST https://your-project.vercel.app/api/setup \
     -H "x-setup-secret: YOUR_SETUP_SECRET"
   ```

   Expected reply: `{"ok":true,"tables":[...]}`. It is idempotent — running
   it again is harmless and never drops data.
3. Open the site, open a country, take a test — your progress now saves
   server-side. Refresh: it should still be there.
4. Optional but tidy: delete the `SETUP_SECRET` env var afterwards. Setup
   then disables itself. (Add it back if you ever need to re-run setup.)

## Step 5 — Custom domain (later, optional)

Project **Settings → Domains** → add your domain and follow the DNS
instructions. HTTPS is automatic.

## How user identity works (no signup)

Each browser gets an anonymous UUID stored in `localStorage` and sent as the
`x-user-id` header. Progress, mistakes, attempts and opinions are stored in
Postgres under that id, so every aspirant has their own data with zero
friction. Honest limits of this choice:

- Clearing browser storage or switching phone/browser = fresh profile.
- It is **not** real authentication: anyone who learns an id could read that
  profile's progress. The data is low-sensitivity (quiz scores and practice
  answers), but don't store anything private in it.
- Real accounts (e.g. Clerk/Auth.js + a `users` table) can replace the
  anonymous id later without changing the API shape.

## API reference

All endpoints require the `x-user-id: <uuid>` header (the client sends it
automatically) and validate input server-side with zod.

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/progress` | GET | Mastery, attempts, mistakes, opinions for this user |
| `/api/mark-seen` | POST | Mark a country seen |
| `/api/record-answers` | POST | Record answers, update mastery, save mistakes |
| `/api/save-attempt` | POST | Save a test attempt |
| `/api/save-opinion` | POST | Save a daily Mains/opinion answer |
| `/api/resolve-mistake` | POST | Mark a mistake resolved/reopened |
| `/api/reset-progress` | POST | Clear only this user's data |
| `/api/setup` | POST | One-time table creation (needs `x-setup-secret`) |

## Local development

```bash
npm install
npm run build     # typechecks client + api, then builds the frontend
npm run dev       # frontend only; /api calls will fail without a backend
```

For full local dev with functions + database, use the Vercel CLI:
`npm i -g vercel`, then `vercel link`, `vercel env pull .env.local`,
`vercel dev`.

## Honest limits

- **Free tiers:** Vercel Hobby + Neon free tier are enough for early users.
  Heavy traffic or a big database will eventually need paid plans; check
  current limits on their pricing pages before relying on numbers.
- **Cold starts:** serverless functions may take a moment on first hit after
  idle. The map/content render instantly regardless; only saving waits.
- **Bundle size:** the JS bundle is ~1 MB (~330 KB gzipped) because the world
  map geometry and all country/feature data are bundled in — deliberately,
  so the map never depends on an external tile server. First load on slow
  networks will feel it; after that it's cached.
- **Font:** headings use the Spectral font from Google Fonts (the only
  external request; if it fails, a serif fallback is used). The map itself
  makes zero external requests.
- **Content accuracy limits carry over from the original site:** the PYQ bank
  is 32 verified questions (growing), features without a verified PYQ say so,
  and why-in-news/summits data is only as fresh as its last verification date
  shown in the app.
- **Existing Muse-site progress does not migrate** — the Vercel database
  starts empty, and each visitor starts fresh.
