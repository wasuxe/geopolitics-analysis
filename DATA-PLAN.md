# Data Plan

## Context provenance
- `i want to cover every contry` (prior user statement; drives the all-195-countries basic layer with honest Basic/Deep labelling)
- `divide the development into 5 stages build stage 1 and tell me` (prior user statement; only Stage 1 Foundation + Africa deep is built, Stages 2-5 shown locked)
- Roadmap file `~/workspace/upsc-world-geography/feature-plan-roadmap.md` §14 (handed-off source; Stage 1 scope, 80% unlock gate, mastery states unseen/seen/tested/mastered, accuracy rules)
- Parent handoff Stage 1 requirements (dark atlas UI, blank-map practice, timed Africa test, starter PYQs, saved progress/mistakes, data-sources note)

## Tested sources
### mledoze/countries dataset (build-time country basics)
**Used by**: build-time generation of `client/src/data/countries.json` (not fetched at runtime)
**Test command**: `curl -sL 'https://raw.githubusercontent.com/mledoze/countries/master/countries.json' -o /tmp/mledoze.json` + python filter
**Sample output**: 250 entries; `unMember` = 194 (incl. Vatican City); + Palestine (PSE) = exactly 195; Africa UN members = 54; every selected country has capital + currency; spot checks correct (Tanzania Dodoma, Eswatini Lobamba, Ivory Coast Yamoussoukro, Kazakhstan Astana, South Africa Pretoria/Bloemfontein/Cape Town)
**Processing**: keep `unMember || cca3=='PSE'` (195 = 193 UN + Vatican + Palestine); fields name, cca3, capital(s), currencies, languages, borders (resolved to neighbour names, dropping non-195 territories), region/subregion mapped to continent (Americas split North/South via subregion), latlng, landlocked, area. REST Countries v3.1 was tried first and is deprecated (API returns version_deprecated), hence mledoze (the dataset REST Countries itself derives from; ODbL attribution shown in sources note).

### Meta published country boundaries (runtime map overlay)
**Used by**: client map choropleth overlay (Africa deep vs basic vs selected), fetched at runtime
**Test command**: `curl -s 'https://external.xx.fbcdn.net/maps/static/boundaries/v2/countries.json'`
**Sample output**: 2.1MB GeoJSON FeatureCollection, 242 features with `iso_3`/`name` properties; all 195 selected cca3 codes present in boundaries
**Processing**: fetch once in client, join `value` by iso_3 (Africa=deep, others=basic, selected highlighted via second filtered overlay); render via `MapViewer` from `@hatch/space-sdk/map` with `baseStyle:'dark'` per maps reference; pins at country latlng handle tap-to-open (overlay features have no click callback) and blank-map identification; `onUnavailable` falls back to the country list.

### Africa deep layer + physical geography (hand-authored, qualitative)
**Used by**: `client/src/data/africa-deep.ts` — per-country UPSC one-liner + India angle for all 54, plus rivers/mountains/deserts/resources/chokepoints-ports sections
**Processing**: written from stable, well-established geography (no volatile statistics, no invented figures); where a specific number is not certain it is omitted. India angles kept qualitative (diaspora, trade, strategic) without fabricated values.

### UPSC PYQs (starter set, verified via web search)
**Used by**: `client/src/data/pyqs.ts`, attempt mode with original explanations
**Checked with**: browser.search cross-checks confirming question text, options, year and key for e.g. 2019 seas/bordering pairs (Mediterranean-Morocco), 2023 Congo Basin (Cameroon), 2023 conflict pairs (Tigray-Ethiopia), 2022 regions-in-news pairs (Amhara/Cabo Delgado), 2022 Lake Faguibine (Mali), 2003 Victoria Falls-Zambezi, 2000 Lake Victoria Tanzania-Uganda. Only questions confirmed by at least two independent listings ship; each tagged to countries/places; set labelled a starter set.

## Long-term data behavior
- **Refresh policy**: none; country basics are a build-time snapshot with a visible sources/last-verified note. Map boundaries fetched live from Meta's published geometry.
- **Growth**: user progress only — per-country mastery rows (Africa), test attempts, mistake notebook entries; starts empty.
- **Ordering**: countries alphabetical within continent; mistakes newest first; test history newest first.
- **Time semantics**: attempt/mistake timestamps are creation instants rendered viewer-local.

## Rejected approaches
- **Tried**: REST Countries v3.1 API
  **Why rejected**: deprecated, returns `countries.version_deprecated`; mledoze source dataset used instead at build time.
- **Tried**: hand-drawn SVG world/Africa map
  **Why rejected**: maps reference requires Meta map control + published boundary geometry; pins + choropleth overlay give tap-to-open and blank-map practice within that.

## Stages 2-5 (added 24 Dec 2026, user: "abb saare stage kardo full accuracy ke saath")
- Deep layer extended to all 195 countries (`client/src/data/deep.ts`): qualitative UPSC one-liner + India angle per country, continent physical sections with layer toggles, resources atlas, chokepoints master list. No volatile statistics; disputed areas neutral (Cyprus, Crimea, Palestine, Kashmir/Wakhan wording).
- PYQ bank expanded only with cross-checked questions: 2018 regions-in-news (Catalonia/Crimea/Mindanao/Oromia), 2011 Kra Isthmus, 2011 Southeast Asia significance, 2010 Malacca-Singapore, 2007 longest river (Amazon among options; Nile rivalry noted), 2004 Panama borders. Each verified against at least two published listings via web search 24 Dec 2026.
- Trade simulation quantities: U.S. EIA World Oil Transit Chokepoints 2024 oil flows — Malacca 22.5, Hormuz 20.7, Suez+SUMED 4.8, Bab-el-Mandeb 4.1 million b/d (Bab-el-Mandeb 2023: 9.3; Suez+SUMED 2023: 8.8) — verified via web search 24 Dec 2026, shown with source+year on screen. Panama, Gibraltar, Turkish Straits, Mozambique Channel, Danish Straits, Dover: no verified figure at build time, labelled "Quantity not yet sourced" in UI. Country trade cards qualitative only for 20 major traders; others labelled not yet sourced.
- Why-in-news: no live feed; section labelled last verified 24 Dec 2026 with recurring themes only, no fabricated news.
- Daily opinions saved in new `opinions` table (migration 0003); existing mastery/attempts/mistakes preserved, mastery now tracked for all 195 countries.
- "What if this country stops trade with India?" mode (user voice idea, 24 Dec 2026): scenario analysis for 12 major partners (Russia example first), qualitative import/export/sector/alternative/route impact cards, explicitly labelled scenario analysis distinct from sourced data; no percentages or price predictions.

## Summits & conferences layer (added 24 Dec 2026)
- User idea: major conferences in the simulation — host country/city, date, "one week/month ago" relative labels, topic, participants, outcomes. Example given (Xi+Putin+Trump in Beijing on nuclear war) was hypothetical; research found the real trilateral in Shenzhen, 19 Nov 2026, on APEC sidelines, four-point Declaration toward Peace incl. nuclear-risk dialogue — shipped as a real card, clearly distinguished. A separate dashed-purple what-if summit simulator is labelled hypothetical scenario analysis.
- Dataset `client/src/data/summits.ts`: 31 real summits 2025–2027 (G20, BRICS, SCO, Quad, COP, UNGA, ASEAN, APEC, G7, NATO, Davos, BIMSTEC, AU, Raisina, US-China-Russia trilateral), verified via web search 24 Dec 2026 against official/cross-checked sources; each card carries source label + verbatim source URL and dataset last-verified date. Future events without officially confirmed date/venue (BRICS China 2027, SCO Pakistan 2027, COP32, APEC Phu Quoc, ASEAN Singapore May 2027) labelled tentative/unconfirmed; no fabricated outcomes/quotes.
- Key source URLs (verbatim): https://www.inss.org.il/publication/shenzhen-summit/ · https://www.mintaffairs.com/important-current-affairs/international-summits-2026 · https://www.mintaffairs.com/important-current-affairs/g20-miami-summit-2026 · https://events.weforum.org/en/listing · https://www.act.nato.int/activities/nato-summit/ · https://bimstec.org/event/247/thailand-hosts-the-6th-bimstec-summit-in-bangkok-on-04-april-2025- · https://cop30.br/en/news-about-cop30/faq · https://commonslibrary.parliament.uk/research-briefings/cbp-12258 · https://www.state.gov/81st-session-united-nations-general-assembly · https://bharatscorecard.org/articles/quad-2026-manila-summit · https://thebostonreport.com/world-news/diplomacy/summit-calendar/ · https://notordinaryblogger.com/international-summits-2027-calendar/

## Self-contained map fix (24 Dec 2026, user screenshot: trade map "pura blank")
- Root cause: every map used Meta `MapViewer`, which loads tiles/style from `external.xx.fbcdn.net` at runtime, plus a runtime fetch of `https://external.xx.fbcdn.net/maps/static/boundaries/v2/countries.json`. That host never answered on the user's device (and is blocked in audit), so maps rendered as silent blank boxes; trade view also swallowed `onUnavailable` and animated ship pins through MapViewer, which fully redraws on pin changes.
- Fix: boundary geometry fetched once at build time from the same Meta published countries GeoJSON (242 features, 2.1MB), simplified with Douglas-Peucker (tolerance 0.045°, tiny islets dropped, 31,362 points, ~430KB path data), pre-projected to Web-Mercator degrees, and bundled as `client/src/data/world-geometry.ts` (all 195 app countries present, verified). New `client/src/AtlasMap.tsx` draws it as SVG with drag-pan, zoom buttons, pins, country highlighting, route lines and animated ships — zero external map requests in every view (home, blank-map practice, tests, trade, summits). Attribution link (© OpenStreetMap contributors, Map Data Legal Notices) shown under each map.
