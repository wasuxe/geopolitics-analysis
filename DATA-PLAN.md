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
