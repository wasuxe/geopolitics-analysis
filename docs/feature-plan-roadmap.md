# UPSC World Geography — Feature Plan & Roadmap

*Prepared 24 Dec 2026. Product idea by Waseem: a website where a UPSC aspirant masters world geography stage by stage — continent by continent — with a trade simulation through straits/chokepoints, PYQs on the map, and a daily opinion (Mains-style) practice. This is a plan only; nothing is built yet.*

---

## 1. The core idea (one line)

**"Map ko level-by-level jeeto."** Geography is not read chapter by chapter; it is conquered region by region on an interactive map, and every level unlocks only after a test proves mastery.

Why this can work for UPSC:
- Prelims geography is heavily map/location based (countries, straits, rivers, resources, places in news).
- Mains needs the *why* behind locations — trade routes, chokepoints, resources, India's interests.
- Most aspirants revise maps from static atlas pages and forget. Testing + spaced repetition fixes retention.

Design rule for everything below: **every feature must either (a) put a place on the map, (b) test it, or (c) connect it to India / current affairs.** If a feature does none of these, it does not ship.

---

## 2. The stage system (the spine of the product)

### Stage order
Waseem's instinct: start with Africa, then South America, level rising until the whole world is mastered. One honest suggestion to decide before building:

- **Option A (Waseem's order):** Africa → South America → North America → Europe → Asia → Oceania → World Final.
  - Pro: Africa is the weakest area for most aspirants and very frequently asked; starting there is a strong hook.
- **Option B (UPSC-weightage order):** Asia (India's neighbourhood first) → Africa → Europe → North America → South America → Oceania → World Final.
  - Pro: Asia/neighbourhood carries the most Prelims + Mains weight and connects to IR/current affairs daily.

Either way, the last stage is **World Final**: mixed tests across all continents, all chokepoints, all resources — "whole knowledge of every country and facts," as Waseem put it.

### What each stage contains
For every continent stage, the same fixed structure (so the user always knows the pattern):

1. **Countries & capitals** — click any country on the map → country card (capital, currency, language, neighbours, one-line UPSC fact).
2. **Physical layer** — major rivers, mountain ranges, deserts, plateaus, lakes, ocean currents touching that continent.
3. **Resources layer** — oil/gas, lithium, rare earths, uranium, major minerals, agricultural belts.
4. **Chokepoints & ports** — straits, canals, gulfs, major ports in/near that continent.
5. **India angle** — India's trade, diaspora, agreements, and strategic interest in that region.
6. **PYQs of this continent** — tagged on the map (see §5).
7. **Stage test (unlock gate)** — blank-map identification + MCQ mix, timed. Suggested gate: ≥80% to unlock the next continent; below that, the weak spots go into revision (see §8) and the test can be retaken.

### Every country covered (Waseem's requirement, 24 Dec 2026)
The end state covers **every country** — no continent left as a summary. Working definition to confirm in Phase 0: the ~195 widely recognised countries (193 UN member states + 2 UN observer states), grouped by continent (roughly: Africa 54, Asia 48–49, Europe 44, North America 23, South America 12, Oceania 14 — exact counts depend on the list definition chosen, which is why Phase 0 locks the list and its source first).

Coverage has two depths, so "every country" is true from early on without making everything shallow:
- **Basic coverage for all ~195 countries from the start:** every country exists on the map with a card — capital, currency, language, neighbours, region. This comes from a structured dataset (licence to verify), so no country is missing even before its stage unlocks.
- **Deep UPSC coverage stage by stage:** the one-line UPSC fact, India angle, resources, chokepoints, PYQs and tests are written/verified continent by continent in stage order. A country is only marked "mastered-able" when its deep layer is done — the site must label which depth each country currently has, never pretend a basic card is full coverage.

Small island nations get the same card treatment, not a footnote — UPSC does ask about island nations (Pacific, Caribbean, Indian Ocean), especially in "places in news" questions.

### Mastery, not completion
Each country/place has a mastery state: *unseen → seen → tested → mastered*. The continent progress bar fills by mastery, not by pages read. This is what makes "level badh raha hai" feel real.

---

## 3. The map (home screen)

- Full-screen interactive world map is the home screen — not a dashboard of cards. The map *is* the product.
- Zoom into the current stage's continent; locked continents are dimmed with a lock + "pass Africa test to unlock" style hint.
- Click any country/place → side panel card (facts, PYQs, India angle, "why in news" if applicable).
- Layer toggles: Political / Rivers / Mountains / Deserts / Climate / Resources / Trade routes / Chokepoints. One layer at a time by default to avoid clutter.
- Search any place → map flies to it and opens its card.
- **Blank-map mode:** labels off; the site names a place, user clicks it; or a place is highlighted, user names it. This is the single highest-value practice mode for Prelims.

UI direction (Waseem asked for immaculate UI): dark, atlas-like, premium — deep navy/ocean background, gold/teal accents (his established style), smooth zoom, no clutter, big readable labels, works one-handed on mobile for revision in transit.

---

## 4. Trade simulation (the differentiator)

Animated flows on the map showing how goods actually move:

- Pick a commodity (crude oil, LNG, coal, semiconductors, lithium, food grains…) or a country, and see animated routes: **from where → through which strait/canal → to where.**
- Chokepoint focus: Strait of Hormuz, Strait of Malacca, Bab-el-Mandeb, Suez Canal, Panama Canal, Strait of Gibraltar, Turkish Straits, Danish Straits, Mozambique Channel, etc. Click a chokepoint → what passes through it, how much (with source + year), who depends on it, what happens if it closes.
- **"What if it closes?" mode:** simulate a blockage (e.g. Hormuz closed) → affected importers light up, India's exposure is shown. This is exactly the Mains GS-2/GS-3 angle.
- Country trade card: top exports, top imports, top partners, and specifically **trade with India**.
- Continent trade cycle view: how a continent trades within itself vs with the world (Waseem's "trade cycle of this continent" idea).

**Accuracy rule (non-negotiable):** every trade number carries its source and year on screen. No guessed figures — an aspirant memorising a wrong number is worse than no number. Candidate data sources to verify (licence + freshness) before building: UN Comtrade, OEC, World Bank WITS, EIA chokepoint data, IMF Direction of Trade. Until verified, the simulation shows routes qualitatively and labels quantities as "to be sourced."

---

## 5. PYQs on the map

- UPSC Prelims (and relevant Mains) geography PYQs, filterable by continent, topic (straits, rivers, resources, places in news…), and year.
- Every PYQ is **pinned to the map**: open the question → the place(s) highlight; answer with a one/two-line explanation written in our own words.
- "Attempt mode": answer first, then reveal — with the map hint available only after attempting (so it tests, not spoils).
- Wrong PYQs automatically enter the revision notebook (§8).
- Note on content: PYQ facts/questions are factual exam material; explanations must be original, not copied from coaching material.

---

## 6. Daily opinion → Mains practice

Waseem's idea, sharpened so it builds answer-writing skill instead of becoming a comment section:

- One prompt per day, tied to a place on the map, e.g. *"Strait of Hormuz band ho jaye to India ke liye sabse bada risk kya hoga? ~150 words."*
- User writes and submits; then can read others' answers, and see a short model outline (points, not a full copy-paste answer) after submitting.
- Prompts rotate across GS-1 (geography), GS-2 (IR), GS-3 (economy/security/environment) angles of the same map.
- Streak for daily writing; best answers highlighted.
- Needs moderation from day one (even simple: report + remove), because open text + aspirants = spam eventually.

---

## 7. "Why in news" layer (current affairs × geography)

- Places in the news this week glow on the map; click → 3 lines: what happened, where exactly, why it matters for UPSC.
- Each news place links to its country card + related PYQs, so current affairs revision automatically revises static geography.
- A weekly 10-question "places in news" test.
- Editorial cost is real: someone must write these 3-liners. Start manual (Waseem, while studying — it doubles as his own revision), automate later only if quality holds.

---

## 8. Revision engine (retention)

- **Mistake notebook:** every wrong answer (map test, PYQ, blank-map) is saved with the place pinned.
- **Spaced repetition:** weak places return after 1 day, 3 days, 7 days, 21 days until answered correctly twice in a row.
- **Daily 5-minute revision:** one mixed mini-test (map + PYQ + news place) — designed for the metro/bus, not the desk.
- Progress view: per-continent mastery %, weakest topics (e.g. "African capitals 62%, straits 91%"), streak.

---

## 9. Extra features worth adding (in priority order)

1. **Compare two countries** — side-by-side card (area, population, GDP, resources, India trade). Great for Mains examples.
2. **Resources atlas** — one screen: lithium triangle, rare-earth producers, oil reserves, uranium — the most-asked modern geography.
3. **Rivers & mountains special stages** — cross-continent physical geography tests (world rivers, ranges, deserts, currents, climate zones).
4. **India's neighbourhood deep-dive** — borders, disputed areas (carefully, factually), connectivity projects (Chabahar, INSTC, Kaladan…), island nations.
5. **Timeline mode** — how borders/blocs changed (e.g. new countries, EU/NATO expansion) — occasional but high-value questions.
6. **Mains value-addition box** — per topic: 2–3 quotable facts, a diagram idea, a committee/report name. (Later phase.)
7. **Leaderboard / friends challenge** — only after the core loop is sticky; competition without content is empty.

Explicitly **not** in scope early: full syllabus coverage (polity/history/etc.), video lectures, paid courses, social feed. Geography depth first.

---

## 10. Roadmap (build order)

### Phase 0 — Decide (before any code)
- Stage order: Option A (Africa first) vs Option B (Asia first).
- One continent for MVP (recommendation: whichever is Stage 1).
- Data sources verified for: country facts, map shapes, trade numbers (licence + update frequency).

### Phase 1 — MVP (the smallest lovable version)
- Interactive map (one continent fully, rest of world visible but locked/dimmed).
- Country cards: capital, currency, language, neighbours, UPSC one-liner, India angle.
- Layers: political + rivers/mountains/deserts for that continent.
- Blank-map practice + stage test with unlock gate (even if next stage is "coming soon").
- PYQs for that continent, pinned to map, attempt mode.
- Mistake notebook (basic list; spaced repetition can start simple).
- **Success test:** Waseem himself revises that continent from this site for a week and prefers it to his atlas/notes.

### Phase 2 — The differentiator
- Trade simulation: routes + chokepoints + "what if it closes" (qualitative first, sourced numbers as verified).
- Second and third continents; full stage-unlock chain working.
- Spaced repetition + daily 5-minute revision + streaks.
- Resources atlas.

### Phase 3 — Daily habit
- Daily opinion / Mains prompt with model outlines + moderation.
- "Why in news" layer + weekly news-places test.
- Remaining continents + World Final stage.
- Compare countries; rivers/mountains special stages.

### Phase 4 — Only if people actually use it
- Accounts synced across devices, leaderboards, friends challenges.
- Hindi language toggle.
- Mains value-addition boxes; answer peer-review.
- Mobile app wrapper if web usage proves demand.

---

## 11. Content & data plan (the hidden work)

The website is 30% code, 70% trustworthy content. Per continent, someone must write/verify: country one-liners, India angles, PYQ explanations, chokepoint facts, news 3-liners. Plan for that honestly:

- Country basics (capital/currency/language) from a structured dataset — verify licence before use (e.g. REST Countries-type sources; map shapes from Natural Earth-type sources).
- UPSC one-liners + India angle: written by Waseem from his own study notes — this doubles as his revision, which is the whole point.
- Trade numbers: only from named sources with year shown (§4 accuracy rule).
- PYQs: collected year-wise, explanations original.
- Every fact card shows "last verified" date. Geography changes (capitals, borders, governments) — stale facts destroy trust with aspirants fast.

---

## 12. Risks & honest limits

- **Time vs preparation:** Waseem is himself an aspirant. The build must serve his preparation (content = his revision), not compete with it. Cap build phases; if a phase doesn't help his own study, pause it.
- **Data accuracy:** one wrong capital/trade figure shared in aspirant groups kills credibility. Source + date on everything.
- **Scope creep:** "whole world, every fact" is the end state, not v1. One continent done deeply beats seven done shallowly.
- **Opinion feature moderation:** open text needs rules from day one.
- **Disputed boundaries:** show maps factually and neutrally, follow standard Indian official depiction where relevant, and avoid editorialising. This matters for an Indian exam audience.

---

## 13. Decisions needed from Waseem

1. Stage order — Africa first (your idea) or Asia/neighbourhood first (UPSC weightage)?
2. MVP continent = Stage 1 continent, confirm?
3. Trade simulation in Phase 2 (after MVP proves itself) — okay, or is it so central you want a small version in the MVP itself?
4. Daily opinion prompts — you write them (your Mains practice too) or should the site rotate from a prepared bank?
5. Name for the website? (Something map/conquest themed would fit "level-by-level jeeto.")

*Next step on your go: build Phase 1 MVP for the chosen continent — map, country cards, blank-map test, stage unlock, PYQs on map — and label clearly what is demo data vs verified data.*

---

## 14. Development in 5 stages (decided 24 Dec 2026)

Waseem asked to divide development into 5 stages and build Stage 1 first. Stage order follows his original instinct: Africa first.

### Stage 1 — Foundation + Africa deep (BUILDING NOW)
- Immaculate dark atlas UI, map-first home screen.
- **Every country (~195) present** with a basic card: capital, currency, language, neighbours, region/continent. Basic vs deep coverage labelled honestly.
- **Africa deep layer:** all African countries with UPSC one-liner, India angle, major rivers/mountains/deserts, resources, chokepoints/ports around Africa.
- Search any country → card opens.
- Blank-map practice for Africa (labels off, click/name the country) + Africa stage test with score and unlock gate message for Stage 2.
- Africa PYQs pinned/tagged (attempt mode, original explanations) — a starter set, clearly labelled with year; expand in later stages.
- Progress/mastery saved in the app (seen/tested/mastered per African country), mistake list from tests.
- Locked preview of Stages 2–5 so the level journey is visible.
- Explicitly NOT in Stage 1: trade simulation, daily opinion, why-in-news, other continents' deep layers. Those are later stages, shown as locked/coming.

### Stage 2 — Americas + Europe deep
- South America, North America, Europe deep layers (same structure as Africa: UPSC one-liner, India angle, physical, resources, chokepoints/ports).
- Stage tests + unlock chain for each continent; PYQs expanded for these continents.
- Layers: rivers / mountains / deserts / climate toggles across covered continents.

### Stage 3 — Asia + Oceania deep (every country now deep)
- Asia (with India's neighbourhood deep-dive) and Oceania deep layers; island nations included properly.
- Resources atlas (lithium, rare earths, oil, uranium) and chokepoints/ports master list.
- PYQ bank completed across all continents, filter by topic/year/continent.

### Stage 4 — Trade simulation
- Animated trade routes by commodity/country through straits and canals (Hormuz, Malacca, Bab-el-Mandeb, Suez, Panama, Gibraltar…).
- Chokepoint cards with sourced numbers (source + year on screen), "what if it closes?" mode with India exposure.
- Country trade cards: top exports/imports/partners + trade with India; continent trade-cycle view.

### Stage 5 — Daily habit + World Final
- Daily opinion / Mains prompt (map-tied, ~150 words, model outline after submitting, moderation).
- "Why in news" layer + weekly places-in-news test.
- Spaced-repetition revision engine + daily 5-minute mixed test + streaks.
- World Final stage: mixed whole-world mastery test; compare-two-countries; leaderboard/friends challenge and Hindi toggle if usage justifies it.
