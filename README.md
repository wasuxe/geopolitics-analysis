# Geopolitics Analysis — UPSC World Geography

> 🌍 **Live site:** https://muse.ai/s/upsc-world-geography-pxe78lpxmxwux0d/RJ4t5NcHOs3l78iPGgX7bBxuAn-Gj0MpTCYlPKYMmRg — free world-geography practice for UPSC aspirants: continent stages, blank maps, physical geography simulation, chokepoint trade simulation, PYQs, daily Mains.

Map ko level-by-level jeeto — a world-geography learning website for UPSC aspirants, built continent by continent until every country is mastered.

## Status: All 5 stages complete ✅ + Summits layer + Physical geography simulation

Development was divided into 5 stages (full plan in [`docs/feature-plan-roadmap.md`](docs/feature-plan-roadmap.md)), all now built:

1. **Stage 1 — Foundation + Africa deep** ✅
2. **Stage 2 — Americas + Europe deep** ✅
3. **Stage 3 — Asia + Oceania deep** ✅ — every one of the 195 countries is now Deep, plus resources atlas and PYQ bank
4. **Stage 4 — Trade simulation** ✅ — animated routes through straits/chokepoints (Hormuz, Gibraltar, Malacca, Suez, Panama…), "what if it closes?" and "what if this country stops trade with India?" scenario modes
5. **Stage 5 — Daily habit + World Final** ✅ — daily Mains opinion prompt, why-in-news, spaced-repetition revision, 30-question World Final
6. **Summits & Conferences layer** ✅ — 31 real major summits (2025–2027) on the map with an upcoming/recently-held timeline, plus a clearly-labelled hypothetical what-if summit simulator
7. **Physical geography simulation** ✅ — 112 clickable features continent by continent (40 rivers with animated source→mouth flow, 23 mountains, 18 lakes, 17 deserts, 13 grasslands, Greenland); clicking any feature, country, summit or trade route shows the verified PYQs asked on it

## Features

- **All 195 countries Deep** (193 UN members + Vatican + Palestine) — capital, currency, languages, neighbours, UPSC one-liner and India angle for every country.
- **Self-contained world map** — boundary geometry is bundled in the app; every map (home, blank-map practice, tests, trade, summits) draws locally with zero external map requests, so it cannot blank out.
- **Blank-map practice + stage tests** per continent with 80% unlock gates, saved mastery, test history and a mistake notebook.
- **PYQ bank** — 32 verified UPSC Prelims previous-year questions, cross-checked against published papers/keys, tagged to the countries, physical features, summits and trade routes they were asked on, with original explanations. Features without a verified PYQ say so honestly and show a clearly-labelled practice question instead. No invented questions.
- **Trade simulation** — gold route lines, labelled chokepoint pins (tap to simulate closing), ships sailing the route, journey track with pause/restart, drag-to-pan and zoom.
- **Daily Mains prompt** — submit an opinion, then see a model outline; answers are saved. Plus spaced revision, daily 5-minute test, streaks, and compare-two-countries.

## Deploy on Vercel (full backend)

A Vercel-ready version of the site lives in [`vercel/`](vercel/) — same website and content, with the backend as Vercel serverless functions (`vercel/api/`) and progress/opinions stored in Neon Postgres, so every aspirant's progress saves server-side. Step-by-step deployment guide: [`vercel/README-VERCEL.md`](vercel/README-VERCEL.md).

## Tech

TypeScript, React, Tailwind CSS, Drizzle ORM (SQLite), Bun. Map boundaries and country data sources are documented in [`DATA-PLAN.md`](DATA-PLAN.md).

## Data honesty

Every trade figure carries its source and year on screen (e.g. EIA 2024 chokepoint flows); figures that could not be verified are labelled "not yet sourced" rather than guessed. Scenario analysis (trade cutoffs, hypothetical summits) is labelled as such and kept visually distinct from sourced facts. Summit dates that are not officially confirmed are labelled tentative, with a last-verified date on the dataset.
