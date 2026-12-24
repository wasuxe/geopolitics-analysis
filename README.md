# Geopolitics Analysis — UPSC World Geography

Map ko level-by-level jeeto — a world-geography learning website for UPSC aspirants, built continent by continent until every country is mastered.

## Status: All 5 stages complete ✅ + Summits layer

Development was divided into 5 stages (full plan in [`docs/feature-plan-roadmap.md`](docs/feature-plan-roadmap.md)), all now built:

1. **Stage 1 — Foundation + Africa deep** ✅
2. **Stage 2 — Americas + Europe deep** ✅
3. **Stage 3 — Asia + Oceania deep** ✅ — every one of the 195 countries is now Deep, plus resources atlas and PYQ bank
4. **Stage 4 — Trade simulation** ✅ — animated routes through straits/chokepoints (Hormuz, Gibraltar, Malacca, Suez, Panama…), "what if it closes?" and "what if this country stops trade with India?" scenario modes
5. **Stage 5 — Daily habit + World Final** ✅ — daily Mains opinion prompt, why-in-news, spaced-repetition revision, 30-question World Final
6. **Summits & Conferences layer** ✅ — 31 real major summits (2025–2027) on the map with an upcoming/recently-held timeline, plus a clearly-labelled hypothetical what-if summit simulator

## Features

- **All 195 countries Deep** (193 UN members + Vatican + Palestine) — capital, currency, languages, neighbours, UPSC one-liner and India angle for every country.
- **Self-contained world map** — boundary geometry is bundled in the app; every map (home, blank-map practice, tests, trade, summits) draws locally with zero external map requests, so it cannot blank out.
- **Blank-map practice + stage tests** per continent with 80% unlock gates, saved mastery, test history and a mistake notebook.
- **PYQ bank** — verified UPSC previous-year questions only, with continent/topic/year filters and original explanations. No invented questions.
- **Trade simulation** — gold route lines, labelled chokepoint pins (tap to simulate closing), ships sailing the route, journey track with pause/restart, drag-to-pan and zoom.
- **Daily Mains prompt** — submit an opinion, then see a model outline; answers are saved. Plus spaced revision, daily 5-minute test, streaks, and compare-two-countries.

## Tech

TypeScript, React, Tailwind CSS, Drizzle ORM (SQLite), Bun. Map boundaries and country data sources are documented in [`DATA-PLAN.md`](DATA-PLAN.md).

## Data honesty

Every trade figure carries its source and year on screen (e.g. EIA 2024 chokepoint flows); figures that could not be verified are labelled "not yet sourced" rather than guessed. Scenario analysis (trade cutoffs, hypothetical summits) is labelled as such and kept visually distinct from sourced facts. Summit dates that are not officially confirmed are labelled tentative, with a last-verified date on the dataset.
