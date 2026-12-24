# Geopolitics Analysis — UPSC World Geography

Map ko level-by-level jeeto — a world-geography learning website for UPSC aspirants, built continent by continent until every country is mastered.

## Status: Stage 1 of 5 ✅

Development is divided into 5 stages (full plan in [`docs/feature-plan-roadmap.md`](docs/feature-plan-roadmap.md)):

1. **Stage 1 — Foundation + Africa deep** ✅ *(this release)*
2. Stage 2 — Americas + Europe deep
3. Stage 3 — Asia + Oceania deep (every country deep) + resources atlas + full PYQ bank
4. Stage 4 — Trade simulation through straits/chokepoints (Hormuz, Gibraltar, Malacca, Suez, Panama…)
5. Stage 5 — Daily opinion / Mains practice, why-in-news layer, spaced-repetition revision, World Final

## Stage 1 features

- **All 195 countries** (193 UN members + Vatican + Palestine) with searchable basic cards — capital, currency, languages, neighbours. Coverage is labelled honestly: `Basic` vs `Deep`.
- **Africa deep layer** — all 54 African countries with a UPSC one-liner and India angle each, plus rivers, mountains, deserts, lakes, resources and chokepoints sections.
- **Blank-map practice** for Africa — identify countries with labels hidden.
- **Africa stage test** — 15 timed questions, 80% score is the Stage 2 unlock gate.
- **Starter PYQs** — 8 verified UPSC previous-year questions (2000–2023) in attempt mode with original explanations.
- **Saved progress** — per-country mastery, test history and a mistake notebook that persist across reloads.
- Stages 2–5 shown as locked previews.

## Tech

TypeScript, React, Tailwind CSS, Drizzle ORM (SQLite), Bun. Map boundaries and country data sources are documented in [`DATA-PLAN.md`](DATA-PLAN.md).

## Data honesty

Basic vs deep coverage is labelled in the UI. Trade figures (Stage 4) will carry source + year on screen — no guessed numbers for aspirants to memorise.
