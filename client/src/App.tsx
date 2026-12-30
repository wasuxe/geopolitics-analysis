import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { AtlasMap, type AtlasPin } from "./AtlasMap";
import { api } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
const FIELDS = actionFields<typeof Actions>();
import { COUNTRIES, type Country } from "./data/countries";
import { DEEP, CONTINENT_PHYSICAL, CHOKEPOINTS, TRADE_ROUTES, RESOURCES_ATLAS, DAILY_PROMPTS, TRADE_BLOCKADES, type TradeRoute } from "./data/deep";
import { PYQS, type Pyq } from "./data/pyqs";
import { FEATURES, PEAK_LADDER, type GeoFeature, type FeatureKind } from "./data/features";
import { SUMMITS, SUMMITS_VERIFIED, type Summit } from "./data/summits";
import { NEWS_STORIES, NEWS_VERIFIED, type NewsStory } from "./data/news";
import {
  addPending, clearPending, lastAsked, loadPending, newClientRef, recordAsked,
  removePending, setPendingMistakeResolved, type Submission,
} from "./progress-store";

const CONTINENTS = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"];
const byCode = new Map(COUNTRIES.map((c) => [c.cca3, c]));
const byName = new Map(COUNTRIES.map((c) => [c.name, c]));
const inContinent = (name: string) => COUNTRIES.filter((c) => c.continent === name);
const CENTERS: Record<string, { lat: number; lng: number; zoom: number }> = {
  World: { lat: 18, lng: 12, zoom: 1 }, Africa: { lat: 6, lng: 20, zoom: 3 },
  Asia: { lat: 32, lng: 88, zoom: 3 }, Europe: { lat: 50, lng: 14, zoom: 4 },
  "North America": { lat: 40, lng: -100, zoom: 3 }, "South America": { lat: -15, lng: -62, zoom: 3 },
  Oceania: { lat: -22, lng: 145, zoom: 3 },
};
const STAGE_OF: Record<string, string> = {
  Africa: "Stage 1", "South America": "Stage 2", "North America": "Stage 2",
  Europe: "Stage 2", Asia: "Stage 3", Oceania: "Stage 3",
};
type View = "map" | "continents" | "countries" | "physical" | "practice" | "test" | "pyqs" | "trade" | "summits" | "daily" | "progress" | "stages";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i] as T; a[i] = a[j] as T; a[j] = t;
  }
  return a;
}
const pick = <T,>(arr: T[], n: number) => shuffle(arr).slice(0, n);

type MasteryMap = Map<string, { cca3: string; state: string; correct: number; wrong: number }>;
type ProgressData = {
  mastery: { cca3: string; state: string; correct: number; wrong: number }[];
  attempts: { id: number; kind: string; score: number; total: number; durationSec: number; createdAt: string; clientRef?: string | null; pending?: boolean }[];
  mistakes: { id: number; kind: string; cca3: string | null; prompt: string; correctAnswer: string; userAnswer: string; resolved: boolean; createdAt: string; pendingRef?: string; answerIndex?: number }[];
  opinions: { id: number; promptId: string; cca3: string | null; prompt: string; body: string; wordCount: number; createdAt: string }[];
} | undefined;
interface AnswerRecord { cca3: string | null; correct: boolean; prompt: string; correctAnswer: string; userAnswer: string }

// Merge server progress with on-device submissions that could not reach
// the server yet (e.g. guest on the public link). Pending rows are
// labelled, never hidden, and disappear from here once they sync.
function mergePending(server: ProgressData, pending: Submission[]): ProgressData {
  if (pending.length === 0) return server;
  const base = server ?? { mastery: [], attempts: [], mistakes: [], opinions: [] };
  const serverRefs = new Set(base.attempts.map((a) => a.clientRef).filter(Boolean));
  const fresh = pending.filter((s) => !serverRefs.has(s.clientRef));
  if (fresh.length === 0) return server;
  const mastery = new Map(base.mastery.map((m) => [m.cca3, { ...m }]));
  const attempts = [...base.attempts];
  const mistakes = [...base.mistakes];
  fresh.forEach((s, si) => {
    if (s.attemptKind) {
      attempts.unshift({
        id: -(si + 1), kind: s.attemptKind, score: s.score, total: s.total,
        durationSec: s.durationSec, createdAt: s.createdAt, clientRef: s.clientRef, pending: true,
      });
    }
    s.answers.forEach((a, ai) => {
      if (a.cca3) {
        const m = mastery.get(a.cca3) ?? { cca3: a.cca3, state: "seen", correct: 0, wrong: 0 };
        if (a.correct) m.correct++; else m.wrong++;
        m.state = m.correct >= 3 && m.correct / Math.max(1, m.correct + m.wrong) >= 0.75 ? "mastered" : "tested";
        mastery.set(a.cca3, m);
      }
      if (!a.correct) {
        mistakes.unshift({
          id: -(si * 1000 + ai + 1), kind: s.kind, cca3: a.cca3, prompt: a.prompt,
          correctAnswer: a.correctAnswer, userAnswer: a.userAnswer,
          resolved: (s.resolvedMistakes ?? []).includes(ai), createdAt: s.createdAt,
          pendingRef: s.clientRef, answerIndex: ai,
        });
      }
    });
  });
  attempts.sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  mistakes.sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  return { mastery: [...mastery.values()], attempts, mistakes, opinions: base.opinions };
}

function masteryBadge(state: string | undefined) {
  if (state === "mastered") return <span className="text-[11px] font-semibold text-[var(--accent)]">● Mastered</span>;
  if (state === "tested") return <span className="text-[11px] font-semibold text-[var(--gold)]">● Tested</span>;
  if (state === "seen") return <span className="text-[11px] text-[var(--dim)]">● Seen</span>;
  return <span className="text-[11px] text-[var(--dim)]">○ Unseen</span>;
}
const chip = (active: boolean) =>
  `shrink-0 rounded-full px-3.5 py-1.5 text-sm border ${active ? "bg-[var(--accent)] text-[var(--on-accent)] border-transparent font-semibold" : "border-[var(--border)] text-[var(--dim)]"}`;

export function App() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>("map");
  const [selected, setSelected] = useState<Country | null>(null);
  const [mapFocus, setMapFocus] = useState(CENTERS.World as { lat: number; lng: number; zoom: number });
  const [testPreset, setTestPreset] = useState<string>("Africa");
  const [summitPreset, setSummitPreset] = useState<string | null>(null);
  const [physicalPreset, setPhysicalPreset] = useState<string | null>(null);
  const [tradePreset, setTradePreset] = useState<string | null>(null);
  const goPhysical = (preset?: string) => { setPhysicalPreset(preset ?? null); setView("physical"); };
  const goTrade = (preset?: string) => { setTradePreset(preset ?? null); setView("trade"); };
  const goSummitOrg = (org: string) => { setSummitPreset(`org:${org}`); setView("summits"); };
  const progress = useQuery({ queryKey: ["progress"], queryFn: () => api.getProgress({}) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["progress"] });
  const markSeen = useMutation({ mutationFn: (cca3: string) => api.markSeen({ cca3 }), onSuccess: invalidate, onError: () => {} });
  const [pending, setPending] = useState<Submission[]>(() => loadPending());
  const data = useMemo(() => mergePending(progress.data, pending), [progress.data, pending]);
  const mastery = useMemo(() => new Map((data?.mastery ?? []).map((m) => [m.cca3, m])), [data]);

  // Save a finished round: server first (one idempotent call carrying
  // answers + attempt together). If the server refuses (guest on the
  // public link, offline), keep it on this device and say so — never
  // silently drop a test or a mistake again.
  const saveResult = async (sub: Submission): Promise<"saved" | "device"> => {
    try {
      await api.saveTestResult({
        clientRef: sub.clientRef, kind: sub.kind, attemptKind: sub.attemptKind,
        score: sub.score, total: sub.total, durationSec: sub.durationSec, answers: sub.answers,
      });
      setPending(removePending(sub.clientRef));
      invalidate();
      return "saved";
    } catch {
      setPending(addPending(sub));
      return "device";
    }
  };
  // Retry on-device submissions whenever the app loads.
  useEffect(() => {
    const queued = loadPending();
    if (queued.length === 0) return;
    void (async () => {
      for (const sub of queued) {
        try {
          await api.saveTestResult({
            clientRef: sub.clientRef, kind: sub.kind, attemptKind: sub.attemptKind,
            score: sub.score, total: sub.total, durationSec: sub.durationSec, answers: sub.answers,
          });
          setPending(removePending(sub.clientRef));
        } catch { /* still on device; stays visible in Progress */ }
      }
      invalidate();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCountry = (c: Country, fly = true) => {
    setSelected(c);
    if (fly) setMapFocus({ lat: c.lat, lng: c.lng, zoom: 4 });
    if (!mastery.has(c.cca3)) markSeen.mutate(c.cca3);
  };
  const openOnMap = (c: Country) => { openCountry(c); setView("map"); };

  const nav: { id: View; label: string }[] = [
    { id: "map", label: "Map" }, { id: "continents", label: "Continents" },
    { id: "countries", label: `Countries (${COUNTRIES.length})` },
    { id: "physical", label: "Rivers · Mountains · Deserts" },
    { id: "practice", label: "Blank map" }, { id: "test", label: "Tests" },
    { id: "pyqs", label: "PYQs" }, { id: "trade", label: "Trade simulation" }, { id: "summits", label: "Summits & conferences" },
    { id: "daily", label: "Daily" }, { id: "progress", label: "Progress" }, { id: "stages", label: "Stages" },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <header className="px-4 pt-3 pb-2 max-w-6xl mx-auto w-full">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <p className="font-display text-lg text-[var(--gold)]">All 5 stages live · whole world deep</p>
          <p className="text-xs text-[var(--dim)]">{COUNTRIES.length} countries · all {COUNTRIES.length} Deep · 0 Basic</p>
        </div>
        <nav aria-label="Sections" className="mt-2 flex flex-wrap gap-1.5 pb-1">
          {nav.map((n) => (
            <button key={n.id} type="button" onClick={() => setView(n.id)} aria-pressed={view === n.id} className={chip(view === n.id)}>
              {n.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="px-4 pb-10 max-w-6xl mx-auto w-full">
        {view === "map" && <MapHome selected={selected} openCountry={openCountry} focus={mapFocus} setFocus={setMapFocus} mastery={mastery} go={setView} goSummit={(id) => { setSummitPreset(id); setView("summits"); }} goPhysical={goPhysical} goTrade={goTrade} onDone={invalidate} saveResult={saveResult} />}
        {view === "continents" && <ContinentsView openCountry={openOnMap} mastery={mastery} attempts={data?.attempts ?? []} goTest={(c) => { setTestPreset(c); setView("test"); }} goPhysical={goPhysical} />}
        {view === "countries" && <CountriesView openCountry={openOnMap} mastery={mastery} />}
        {view === "physical" && <PhysicalView key={physicalPreset ?? "default"} preset={physicalPreset} openCountry={openOnMap} goTrade={goTrade} goSummit={(id) => { setSummitPreset(id); setView("summits"); }} goSummitOrg={goSummitOrg} onDone={invalidate} saveResult={saveResult} />}
        {view === "practice" && <PracticeView onDone={invalidate} saveResult={saveResult} />}
        {view === "test" && <TestView key={testPreset} preset={testPreset} data={data} onDone={invalidate} saveResult={saveResult} />}
        {view === "pyqs" && <PyqView onDone={invalidate} openCountry={openOnMap} goPhysical={goPhysical} goTrade={goTrade} goSummitOrg={goSummitOrg} saveResult={saveResult} />}
        {view === "trade" && <TradeView key={tradePreset ?? "default"} preset={tradePreset} openCountry={openOnMap} goPhysical={goPhysical} onDone={invalidate} saveResult={saveResult} />}
        {view === "summits" && <SummitsView key={summitPreset ?? "all"} preset={summitPreset} openCountry={openOnMap} goPhysical={goPhysical} goTrade={goTrade} onDone={invalidate} saveResult={saveResult} /> }
        {view === "daily" && <DailyView data={data} onDone={invalidate} openCountry={openOnMap} goDailyTest={() => { setTestPreset("Daily"); setView("test"); }} goTrade={goTrade} goSummitOrg={goSummitOrg} />}
        {view === "progress" && <ProgressView data={data} loading={progress.isPending && pending.length === 0} onDone={invalidate} openCountry={openOnMap} onPendingResolved={(ref, idx, resolved) => setPending(setPendingMistakeResolved(ref, idx, resolved))} onResetLocal={() => { clearPending(); setPending([]); }} />}
        {view === "stages" && <StagesView attempts={data?.attempts ?? []} go={setView} goTest={(c) => { setTestPreset(c); setView("test"); }} />}
        <footer className="mt-10 border-t border-[var(--border)] pt-3 text-xs text-[var(--dim)] leading-relaxed">
          Data sources &amp; last verified 24 Dec 2026: country basics (capital, currency, language, neighbours) from the mledoze/countries dataset (ODbL) · map boundaries bundled in the app (Meta published country geometry, simplified) so maps draw locally with no external requests · deep notes written for UPSC revision, qualitative facts only, no invented statistics · PYQs cross-checked against published UPSC Prelims papers/keys · chokepoint oil figures from U.S. EIA World Oil Transit Chokepoints (2024) where shown, otherwise labelled “not yet sourced”. Summits dataset last verified 24 Dec 2026 — real events only, tentative future dates labelled. Physical features (rivers, lakes, mountains, deserts, grasslands, Greenland) are bundled approximate course/region shapes for learning; facts are qualitative, and the only figures shown are cross-checked continental-highest-peak heights. PYQ bank: 32 verified UPSC Prelims questions, each cross-checked against published papers/keys (Dec 2026) and tagged to the country/feature/summit/route it is about; where no verified PYQ exists the card says so and any practice question is labelled practice, never PYQ. Daily geopolitics stories are hand-verified (last verified {NEWS_VERIFIED}, sources and event dates on each story; no live feed). Test results save to the server in one call, or on-device with a visible 'will sync' label if the server refuses (e.g. guest on the public link) — they are never silently dropped. Boundaries are shown as published by the map provider; disputed areas are described neutrally.
        </footer>
      </main>
    </div>
  );
}

function SearchBox({ openCountry }: { openCountry: (c: Country) => void }) {
  const [q, setQ] = useState("");
  const results = q.trim().length < 2 ? [] : COUNTRIES.filter((c) =>
    c.name.toLowerCase().includes(q.toLowerCase()) || c.capital.join(" ").toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  return (
    <div className="relative">
      <label htmlFor="country-search" className="sr-only">Search any country or capital</label>
      <input id="country-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any country or capital…"
        className="w-full rounded-xl bg-[var(--surface)] border border-[var(--border)] px-4 py-3 text-base outline-none focus:border-[var(--accent)]" />
      {q.trim().length >= 2 && (
        <ul className="absolute z-20 mt-1 w-full rounded-xl bg-[var(--surface2)] border border-[var(--border)] overflow-hidden shadow-xl">
          {results.length === 0 && <li className="px-4 py-3 text-sm text-[var(--dim)]">No country matches “{q}”.</li>}
          {results.map((c) => (
            <li key={c.cca3}>
              <button type="button" className="w-full text-left px-4 py-2.5 hover:bg-[var(--surface)] flex justify-between gap-2"
                onClick={() => { openCountry(c); setQ(""); }}>
                <span>{c.flag} {c.name}</span>
                <span className="text-xs text-[var(--dim)]">{c.capital.join(", ")} · Deep</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CountryCard({ c, openCountry, mastery, goSummit, goPhysical, goTrade, goSummitOrg, onDone, saveResult }: {
  c: Country; openCountry: (c: Country) => void; mastery: MasteryMap; goSummit?: (id: string) => void;
  goPhysical?: (preset?: string) => void; goTrade?: (preset?: string) => void;
  goSummitOrg?: (org: string) => void; onDone?: () => void; saveResult?: LinkProps["saveResult"];
}) {
  const hosted = SUMMITS.filter((x) => x.country === c.cca3);
  const featuresHere = FEATURES.filter((f) => f.countries.includes(c.cca3));
  const countryPyqs = PYQS.filter((q) => q.tags.includes(c.cca3));
  const links: LinkProps = { openCountry, goPhysical, goTrade, goSummitOrg, onDone, saveResult };
  const deep = DEEP[c.cca3];
  return (
    <article className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 sm:p-5" aria-label={`${c.name} card`}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-3xl leading-tight">{c.flag} {c.name}</h2>
          <p className="text-sm text-[var(--dim)]">{c.region} · {c.continent}{c.landlocked ? " · Landlocked" : ""}</p>
        </div>
        <div className="text-right">
          <span className="inline-block rounded-full px-2.5 py-1 text-xs font-semibold bg-[var(--accent)] text-[var(--on-accent)]">
            Deep · {STAGE_OF[c.continent]}
          </span>
          <div className="mt-1">{masteryBadge(mastery.get(c.cca3)?.state)}</div>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div><dt className="text-[var(--dim)] text-xs">Capital</dt><dd className="font-semibold text-base">{c.capital.join(" · ")}</dd></div>
        <div><dt className="text-[var(--dim)] text-xs">Currency</dt><dd>{c.currencies.join("; ")}</dd></div>
        <div className="col-span-2"><dt className="text-[var(--dim)] text-xs">Language(s)</dt><dd>{c.languages.join(", ")}</dd></div>
        <div><dt className="text-[var(--dim)] text-xs">Area</dt><dd>{c.area.toLocaleString("en-IN")} km²</dd></div>
        <div><dt className="text-[var(--dim)] text-xs">Official name</dt><dd>{c.official}</dd></div>
      </dl>
      <div className="mt-3">
        <p className="text-[var(--dim)] text-xs mb-1.5">Neighbours</p>
        {c.neighbours.length === 0
          ? <p className="text-sm">No land neighbours (island / maritime borders only).</p>
          : <div className="flex flex-wrap gap-1.5">{c.neighbours.map((n) => {
              const nc = byName.get(n);
              return nc ? <button key={n} type="button" onClick={() => openCountry(nc)}
                className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">{nc.flag} {n}</button>
                : <span key={n} className="text-xs">{n}</span>;
            })}</div>}
      </div>
      {deep && (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl bg-[var(--surface2)] p-3.5">
            <p className="text-xs font-semibold text-[var(--gold)] tracking-wide">UPSC ONE-LINER</p>
            <p className="mt-1 text-[15px] leading-relaxed">{deep.fact}</p>
          </div>
          <div className="rounded-xl bg-[var(--surface2)] p-3.5">
            <p className="text-xs font-semibold text-[var(--accent)] tracking-wide">INDIA ANGLE</p>
            <p className="mt-1 text-[15px] leading-relaxed">{deep.india}</p>
          </div>
        </div>
      )}
      <div className="mt-4">
        <p className="text-[var(--dim)] text-xs mb-1.5">Summits &amp; conferences hosted here</p>
        {hosted.length === 0
          ? <p className="text-sm text-[var(--dim)]">No major summit in our verified list for {c.name} (2025–2027).</p>
          : <div className="flex flex-wrap gap-1.5">{hosted.map((x) => (
              <button key={x.id} type="button" onClick={() => goSummit?.(x.id)}
                className="rounded-full border border-[var(--gold)] text-[var(--gold)] px-2.5 py-1 text-xs">
                ◆ {x.name} · {x.city} · {relativeLabel(x)}{x.confirmed ? "" : " · tentative"}
              </button>))}</div>}
      </div>
      <div className="mt-4">
        <p className="text-[var(--dim)] text-xs mb-1.5">Rivers, lakes, mountains, deserts &amp; grasslands here — tap for the simulation + PYQs</p>
        {featuresHere.length === 0
          ? <p className="text-sm text-[var(--dim)]">No major feature in the simulation layer for {c.name} yet.</p>
          : <div className="flex flex-wrap gap-1.5">{featuresHere.map((f) => (
              <button key={f.id} type="button" onClick={() => goPhysical?.(f.id)}
                className="rounded-full border border-[var(--accent)] text-[var(--accent)] px-2.5 py-1 text-xs">
                {KIND_META.find((k) => k.id === f.kind)?.icon} {f.name}
              </button>))}</div>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={chip(false)} onClick={() => goTrade?.(c.cca3)}>🚢 Trade &amp; deals simulation for {c.name}</button>
          <button type="button" className={chip(false)} onClick={() => goPhysical?.(`continent:${c.continent}`)}>🌍 {c.continent} physical simulation</button>
        </div>
      </div>
      <PyqSection title={`PYQs asked on ${c.name}`} pyqs={countryPyqs}
        emptyLabel={`No verified PYQ in the bank yet tagged to ${c.name}.`} links={links}>
        <PracticeCard
          question={`What is the capital of ${c.name}?`}
          options={seededShuffle([c.capital[0] ?? c.name, ...seededShuffle(COUNTRIES.filter((x) => x.continent === c.continent && x.cca3 !== c.cca3), c.cca3).slice(0, 3).map((x) => x.capital[0] ?? x.name)], c.cca3 + "cap")}
          answer={seededShuffle([c.capital[0] ?? c.name, ...seededShuffle(COUNTRIES.filter((x) => x.continent === c.continent && x.cca3 !== c.cca3), c.cca3).slice(0, 3).map((x) => x.capital[0] ?? x.name)], c.cca3 + "cap").indexOf(c.capital[0] ?? c.name)}
          explain={`${c.capital.join(" · ")} is the capital of ${c.name} (${c.region}, ${c.continent}).`}
          cca3={c.cca3} links={links} />
      </PyqSection>
    </article>
  );
}

function MapHome({ selected, openCountry, focus, setFocus, mastery, go, goSummit, goPhysical, goTrade, onDone, saveResult }: {
  selected: Country | null; openCountry: (c: Country, fly?: boolean) => void;
  focus: { lat: number; lng: number; zoom: number }; setFocus: (f: { lat: number; lng: number; zoom: number }) => void;
  mastery: MasteryMap; go: (v: View) => void; goSummit: (id: string) => void;
  goPhysical: (preset?: string) => void; goTrade: (preset?: string) => void; onDone: () => void; saveResult: LinkProps["saveResult"];
}) {
  const [continent, setContinent] = useState("World");
  const pool = continent === "World" ? COUNTRIES : inContinent(continent);
  const pins = pool.map((c) => ({ label: c.name, lat: c.lat, lng: c.lng, cca3: c.cca3 }));
  const selectedIndex = selected ? pins.findIndex((p) => p.cca3 === selected.cca3) : null;
  const mastered = COUNTRIES.filter((c) => mastery.get(c.cca3)?.state === "mastered").length;
  return (
    <div>
      <h1 className="font-display text-3xl sm:text-4xl leading-tight">Poori duniya, <span className="text-[var(--gold)]">level-by-level.</span></h1>
      <p className="mt-1 text-sm text-[var(--dim)]">All {COUNTRIES.length} countries are Deep now — Africa to Oceania. Tap a teal dot, or search any country. Mastered so far: {mastered}/{COUNTRIES.length}.</p>
      <div className="mt-3"><SearchBox openCountry={openCountry} /></div>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Zoom to continent">
        {["World", ...CONTINENTS].map((ct) => (
          <button key={ct} type="button" aria-pressed={continent === ct} className={chip(continent === ct)}
            onClick={() => { setContinent(ct); setFocus(CENTERS[ct] as { lat: number; lng: number; zoom: number }); }}>{ct}</button>
        ))}
      </div>
      <div className="mt-3 rounded-2xl overflow-hidden border border-[var(--border)] p-2 pb-1 bg-[#0a1f33]">
        <AtlasMap center={focus} zoom={focus.zoom} pins={pins}
          selectedIndex={selectedIndex !== null && selectedIndex >= 0 ? selectedIndex : null}
          highlightCode={selected?.cca3 ?? null}
          onSelectPin={(i) => { const pin = pins[i]; const c = pin ? byCode.get(pin.cca3) : undefined; if (c) openCountry(c, false); }}
          onSelectCountry={(code) => { const c = byCode.get(code); if (c) openCountry(c, false); }}
          ariaLabel={`World map, ${continent} view. Tap a country or dot to open it.`}
          className="h-[52vh] min-h-[340px] w-full rounded-xl" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px] items-start">
        <div>
          {selected
            ? <CountryCard c={selected} openCountry={openCountry} mastery={mastery} goSummit={goSummit} goPhysical={goPhysical} goTrade={goTrade} onDone={onDone} saveResult={saveResult} />
            : <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5">
                <h2 className="font-display text-2xl">Har country, deep</h2>
                <p className="mt-1 text-sm text-[var(--dim)] leading-relaxed">Stages 1-3 are complete: every country has a UPSC one-liner and India angle. Learn a continent, test on the blank map, clear its 80% gate — then trade routes, daily opinion and the World Final.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => go("continents")} className="rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-semibold px-4 py-2 text-sm">Explore continents</button>
                  <button type="button" onClick={() => go("trade")} className="rounded-full border border-[var(--gold)] text-[var(--gold)] px-4 py-2 text-sm">Trade simulation</button>
                  <button type="button" onClick={() => goPhysical()} className="rounded-full border border-sky-400 text-sky-300 px-4 py-2 text-sm">〰️ Rivers · ⛰️ Mountains · 🏜️ Deserts simulation</button>
                  <button type="button" onClick={() => go("daily")} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">Today's prompt</button>
                </div>
              </div>}
        </div>
        <aside className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4">
          <h2 className="font-display text-xl">World at a glance</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-[var(--dim)]">
            {CONTINENTS.map((ct) => (
              <li key={ct}><b className="text-[var(--text)]">{ct}</b> · {inContinent(ct).length} countries · {STAGE_OF[ct]} deep</li>
            ))}
            <li>Largest: Russia · Most populous region: Asia</li>
            <li>Longest rivers: Nile &amp; Amazon (measurement rivalry)</li>
          </ul>
          <button type="button" onClick={() => go("test")} className="mt-3 w-full rounded-xl bg-[var(--gold)] text-black font-semibold py-2.5 text-sm">Take a stage test</button>
        </aside>
      </div>
    </div>
  );
}

function ContinentsView({ openCountry, mastery, attempts, goTest, goPhysical }: {
  openCountry: (c: Country) => void; mastery: MasteryMap;
  attempts: { kind: string; score: number; total: number }[]; goTest: (c: string) => void;
  goPhysical: (preset?: string) => void;
}) {
  const [continent, setContinent] = useState("Africa");
  const [layer, setLayer] = useState("All layers");
  const list = inContinent(continent);
  const mastered = list.filter((c) => mastery.get(c.cca3)?.state === "mastered").length;
  const tested = list.filter((c) => ["tested", "mastered"].includes(mastery.get(c.cca3)?.state ?? "")).length;
  const seen = list.filter((c) => mastery.has(c.cca3)).length;
  const best = attempts.filter((a) => a.kind === `stage-test:${continent}` || (continent === "Africa" && a.kind === "stage-test"))
    .reduce((m, a) => Math.max(m, Math.round((a.score / a.total) * 100)), 0);
  const sections = (CONTINENT_PHYSICAL[continent] ?? []).filter((s) => layer === "All layers" || s.title.toLowerCase().includes(layer.toLowerCase().replace(" & drylands", "")));
  const layers = ["All layers", "Rivers", "Mountains", "Deserts", "Climate", "Resources", "Chokepoints"];
  return (
    <div>
      <h1 className="font-display text-3xl">Continents — sab deep</h1>
      <p className="text-sm text-[var(--dim)] mt-1">Every continent has the full treatment: country one-liners, India angles, physical layers, blank-map practice and an 80%-gate stage test.</p>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Choose continent">
        {CONTINENTS.map((ct) => (
          <button key={ct} type="button" aria-pressed={continent === ct} onClick={() => setContinent(ct)} className={chip(continent === ct)}>
            {ct} · {inContinent(ct).length}
          </button>
        ))}
      </div>
      <h2 className="font-display text-2xl mt-5">{continent} — {STAGE_OF[continent]} deep</h2>
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[["Seen", `${seen}/${list.length}`], ["Tested", `${tested}/${list.length}`], ["Mastered", `${mastered}/${list.length}`], ["Best stage test", best ? `${best}%` : "—"]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3">
            <p className="text-xs text-[var(--dim)]">{k}</p><p className="font-display text-2xl mt-0.5">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 h-2.5 rounded-full bg-[var(--surface2)] overflow-hidden" role="progressbar" aria-valuenow={mastered} aria-valuemax={list.length} aria-label={`${continent} mastery`}>
        <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${(mastered / list.length) * 100}%` }} />
      </div>
      <p className="mt-2 text-sm">{best >= 80
        ? <span className="text-[var(--accent)] font-semibold">80% gate cleared for {continent}.</span>
        : <span className="text-[var(--dim)]">Score 80% in the {continent} stage test to clear its gate.</span>}
        <button type="button" onClick={() => goTest(continent)} className="ml-3 rounded-full bg-[var(--gold)] text-black font-semibold px-4 py-1.5 text-sm">Take {continent} test</button>
      </p>
      <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {list.map((c) => (
          <button key={c.cca3} type="button" onClick={() => openCountry(c)}
            className="text-left rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3.5 hover:border-[var(--accent)]">
            <span className="flex justify-between gap-2"><span className="font-display text-lg">{c.flag} {c.name}</span>{masteryBadge(mastery.get(c.cca3)?.state)}</span>
            <span className="block text-sm text-[var(--dim)] mt-0.5">Capital: {c.capital.join(" · ")} · {c.region}</span>
            <span className="block text-[13px] mt-1.5 leading-snug text-[var(--text)]/85 line-clamp-2">{DEEP[c.cca3]?.fact}</span>
          </button>
        ))}
      </div>
      <h2 className="font-display text-2xl mt-8">Physical {continent} — layer toggles</h2>
      <button type="button" onClick={() => goPhysical(`continent:${continent}`)}
        className="mt-3 min-h-11 rounded-full bg-sky-400 px-4 py-2 text-sm font-bold text-[#04263b]">
        ▶ Open {continent} simulation — rivers, lakes, mountains, deserts, grasslands + PYQs
      </button>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Physical geography layer">
        {layers.map((l) => (
          <button key={l} type="button" aria-pressed={layer === l} onClick={() => setLayer(l)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm border ${layer === l ? "bg-[var(--gold)] text-black border-transparent font-semibold" : "border-[var(--border)] text-[var(--dim)]"}`}>{l}</button>
        ))}
      </div>
      <div className="mt-3 space-y-2.5">
        {sections.length === 0 && <p className="text-sm text-[var(--dim)]">No {layer.toLowerCase()} section for {continent} — try another layer.</p>}
        {sections.map((s, i) => (
          <details key={s.title} open={i === 0} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-4 py-3">
            <summary className="font-display text-lg cursor-pointer">{s.title}</summary>
            <ul className="mt-2 space-y-2">
              {s.items.map((it) => (
                <li key={it.name} className="text-sm leading-relaxed"><b className="text-[var(--gold)]">{it.name}.</b> <span className="text-[var(--text)]/90">{it.note}</span></li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      {(continent === "Asia") && (
        <div className="mt-6 rounded-2xl bg-[var(--surface)] border border-[var(--gold)] p-5">
          <h3 className="font-display text-xl">India's neighbourhood — deep dive</h3>
          <p className="text-sm text-[var(--dim)] mt-1">The highest-weightage ring for UPSC. Tap any neighbour for its full card.</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["PAK", "CHN", "NPL", "BTN", "BGD", "MMR", "LKA", "MDV", "AFG"].map((code) => {
              const c = byCode.get(code); return c ? (
                <button key={code} type="button" onClick={() => openCountry(c)} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-sm hover:border-[var(--accent)]">{c.flag} {c.name}</button>
              ) : null;
            })}
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-[var(--text)]/90">
            <li><b className="text-[var(--gold)]">Land borders:</b> Pakistan, China, Nepal, Bhutan, Bangladesh, Myanmar (and Afghanistan via the Wakhan/POK claim).</li>
            <li><b className="text-[var(--gold)]">Maritime neighbours:</b> Sri Lanka, Maldives, plus Indonesia, Thailand and Myanmar in the Andaman Sea.</li>
            <li><b className="text-[var(--gold)]">River systems:</b> Indus (west), Ganga-Brahmaputra-Meghna (east) — treaties and flood cooperation are recurring themes.</li>
          </ul>
        </div>
      )}
      <h2 className="font-display text-2xl mt-8">Resources atlas</h2>
      <p className="text-sm text-[var(--dim)] mt-1">Where the world's critical resources sit — qualitative, no invented rankings. Tap a country to open it.</p>
      <div className="mt-3 grid sm:grid-cols-2 gap-2.5">
        {RESOURCES_ATLAS.map((r) => (
          <article key={r.name} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4">
            <h3 className="font-display text-lg text-[var(--gold)]">{r.name}</h3>
            <p className="text-sm mt-1 leading-relaxed">{r.note}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {r.places.map((code) => { const c = byCode.get(code); return c ? (
                <button key={code} type="button" onClick={() => openCountry(c)} className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">{c.flag} {c.name}</button>
              ) : null; })}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function CountriesView({ openCountry, mastery }: { openCountry: (c: Country) => void; mastery: MasteryMap }) {
  const [continent, setContinent] = useState("All");
  const [q, setQ] = useState("");
  const [compareA, setCompareA] = useState("IND");
  const [compareB, setCompareB] = useState("CHN");
  const list = COUNTRIES.filter((c) =>
    (continent === "All" || c.continent === continent) &&
    (q.trim() === "" || c.name.toLowerCase().includes(q.toLowerCase()) || c.capital.join(" ").toLowerCase().includes(q.toLowerCase())));
  const a = byCode.get(compareA); const b = byCode.get(compareB);
  const rows: [string, (c: Country) => string][] = [
    ["Capital", (c) => c.capital.join(" · ")], ["Continent", (c) => `${c.continent} (${c.region})`],
    ["Currency", (c) => c.currencies.join("; ")], ["Languages", (c) => c.languages.join(", ")],
    ["Area", (c) => `${c.area.toLocaleString("en-IN")} km²`], ["Landlocked", (c) => c.landlocked ? "Yes" : "No"],
    ["Neighbours", (c) => c.neighbours.length ? c.neighbours.join(", ") : "None (island)"],
    ["UPSC one-liner", (c) => DEEP[c.cca3]?.fact ?? ""], ["India angle", (c) => DEEP[c.cca3]?.india ?? ""],
  ];
  return (
    <div>
      <h1 className="font-display text-3xl">Every country — {COUNTRIES.length} of them, all Deep</h1>
      <p className="text-sm text-[var(--dim)] mt-1">193 UN members + Vatican City + Palestine. No Basic labels remain: every country has a UPSC one-liner and India angle.</p>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by continent">
        {["All", ...CONTINENTS].map((ct) => {
          const n = ct === "All" ? COUNTRIES.length : inContinent(ct).length;
          return <button key={ct} type="button" aria-pressed={continent === ct} onClick={() => setContinent(ct)} className={chip(continent === ct)}>{ct} · {n}</button>;
        })}
      </div>
      <label htmlFor="countries-filter" className="sr-only">Filter countries</label>
      <input id="countries-filter" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by country or capital…"
        className="mt-2 w-full rounded-xl bg-[var(--surface)] border border-[var(--border)] px-4 py-2.5 outline-none focus:border-[var(--accent)]" />
      <p className="mt-2 text-xs text-[var(--dim)]" role="status">Showing {list.length} of {COUNTRIES.length} countries</p>
      {list.length === 0
        ? <p className="mt-6 text-[var(--dim)]">No country matches. Clear the filter to see all {COUNTRIES.length}.</p>
        : <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {list.map((c) => (
              <button key={c.cca3} type="button" onClick={() => openCountry(c)}
                className="text-left rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3.5 hover:border-[var(--accent)]">
                <span className="flex justify-between gap-2">
                  <span className="font-display text-lg">{c.flag} {c.name}</span>
                  <span className="text-[11px] font-semibold text-[var(--accent)]">DEEP</span>
                </span>
                <span className="block text-sm text-[var(--dim)] mt-0.5">{c.capital.join(" · ")} · {c.continent}</span>
                <span className="block mt-1">{masteryBadge(mastery.get(c.cca3)?.state)}</span>
              </button>
            ))}
          </div>}
      <h2 className="font-display text-2xl mt-10">Compare two countries</h2>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {([["First country", compareA, setCompareA], ["Second country", compareB, setCompareB]] as const).map(([label, val, set]) => (
          <div key={label}>
            <label htmlFor={`compare-${label}`} className="text-xs text-[var(--dim)]">{label}</label>
            <select id={`compare-${label}`} value={val} onChange={(e) => set(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[var(--surface)] border border-[var(--border)] px-3 py-2.5">
              {COUNTRIES.map((c) => <option key={c.cca3} value={c.cca3}>{c.name}</option>)}
            </select>
          </div>
        ))}
      </div>
      {a && b && (
        <div className="mt-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden">
          <div className="grid grid-cols-[110px_1fr_1fr] sm:grid-cols-[160px_1fr_1fr] text-sm">
            <div className="p-3 border-b border-[var(--border)]" />
            {[a, b].map((c) => (
              <button key={c.cca3} type="button" onClick={() => openCountry(c)} className="p-3 border-b border-[var(--border)] text-left font-display text-lg hover:text-[var(--accent)]">{c.flag} {c.name}</button>
            ))}
            {rows.map(([label, fn]) => (
              <div key={label} className="contents">
                <div className="p-3 border-b border-[var(--border)] text-[var(--dim)] text-xs">{label}</div>
                <div className="p-3 border-b border-[var(--border)] leading-snug">{fn(a)}</div>
                <div className="p-3 border-b border-[var(--border)] leading-snug">{fn(b)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PracticeView({ onDone, saveResult }: { onDone: () => void; saveResult: (sub: Submission) => Promise<"saved" | "device"> }) {
  const [continent, setContinent] = useState("Africa");
  const [mode, setMode] = useState<"click" | "name">("click");
  const [round, setRound] = useState<Country[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [options, setOptions] = useState<Country[]>([]);
  const startedAt = useRef(0);
  const pool = continent === "World" ? COUNTRIES : inContinent(continent);
  const target = round?.[idx] ?? null;
  const done = round !== null && idx >= round.length;
  const score = records.filter((r) => r.correct).length;

  const [saveState, setSaveState] = useState<"saving" | "saved" | "device" | null>(null);
  const lastRound = useRef<string[]>([]);

  const start = (m: "click" | "name") => {
    // Rotate: prefer countries the last round (this device) did not ask.
    const avoid = new Set([...lastAsked(`blank-map:${continent}`), ...lastRound.current]);
    const fresh = shuffle(pool.filter((c) => !avoid.has(c.cca3)));
    const rest = shuffle(pool.filter((c) => avoid.has(c.cca3)));
    const r = [...fresh, ...rest].slice(0, Math.min(10, pool.length));
    lastRound.current = r.map((c) => c.cca3);
    recordAsked(`blank-map:${continent}`, lastRound.current);
    setSaveState(null);
    setMode(m); setRound(r); setIdx(0); setRecords([]); setFeedback(null);
    startedAt.current = Date.now();
    const t = r[0]; if (t) setOptions(shuffle([t, ...pick(pool.filter((c) => c.cca3 !== t.cca3), 3)]));
  };
  const answer = (chosen: Country) => {
    if (!target || feedback) return;
    const correct = chosen.cca3 === target.cca3;
    const rec: AnswerRecord = {
      cca3: target.cca3, correct,
      prompt: mode === "click" ? `Blank map (${continent}): tap ${target.name}` : `Blank map (${continent}): name the highlighted country`,
      correctAnswer: target.name, userAnswer: chosen.name,
    };
    const next = [...records, rec];
    setRecords(next);
    // Save each answer immediately so a wrong tap lands in the mistake
    // notebook even if the round is abandoned halfway.
    void saveResult({
      clientRef: newClientRef(), kind: "blank-map", attemptKind: null,
      score: correct ? 1 : 0, total: 1, durationSec: 0,
      answers: [rec], createdAt: new Date().toISOString(),
    });
    setFeedback(correct ? `Correct — ${target.name}, capital ${target.capital.join(" · ")}.` : `That was ${chosen.name}. The answer is ${target.name} (capital ${target.capital.join(" · ")}). Saved to your mistake notebook.`);
    if (idx + 1 >= (round?.length ?? 0)) {
      setSaveState("saving");
      void saveResult({
        clientRef: newClientRef(), kind: "blank-map", attemptKind: `blank-map:${continent}`,
        score: next.filter((r) => r.correct).length, total: next.length,
        durationSec: Math.round((Date.now() - startedAt.current) / 1000),
        // Answers were already saved one by one; this records the attempt.
        answers: [], createdAt: new Date().toISOString(),
      }).then((state) => { setSaveState(state); onDone(); });
    }
  };
  const nextQ = () => {
    const n = idx + 1; setIdx(n); setFeedback(null);
    const t = round?.[n]; if (t) setOptions(shuffle([t, ...pick(pool.filter((c) => c.cca3 !== t.cca3), 3)]));
  };
  const pins = pool.map((c) => ({ label: c.name, lat: c.lat, lng: c.lng, cca3: c.cca3 }));
  const center = CENTERS[continent] as { lat: number; lng: number; zoom: number };

  return (
    <div>
      <h1 className="font-display text-3xl">Blank-map practice</h1>
      <p className="text-sm text-[var(--dim)] mt-1">No labels. Ten countries a round, any continent — or the whole world. Wrong answers go to your mistake notebook.</p>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Practice continent">
        {[...CONTINENTS, "World"].map((ct) => (
          <button key={ct} type="button" aria-pressed={continent === ct} className={chip(continent === ct)}
            onClick={() => { setContinent(ct); setRound(null); }}>{ct}</button>
        ))}
      </div>
      {!round && (
        <div className="mt-5 grid sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => start("click")} className="text-left rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 hover:border-[var(--accent)]">
            <span className="font-display text-xl">Tap the country</span>
            <span className="block text-sm text-[var(--dim)] mt-1">We name a {continent} country, you tap the country itself (or its dot) on the blank map. Small countries: zoom in with + first — the nearest country to your tap counts.</span>
          </button>
          <button type="button" onClick={() => start("name")} className="text-left rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 hover:border-[var(--accent)]">
            <span className="font-display text-xl">Name the highlight</span>
            <span className="block text-sm text-[var(--dim)] mt-1">A country glows gold, you pick its name from four options.</span>
          </button>
        </div>
      )}
      {round && !done && target && (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="font-display text-xl">{mode === "click" ? <>Tap: <span className="text-[var(--gold)]">{target.name}</span></> : "Which country is glowing gold?"}</p>
            <p className="text-sm text-[var(--dim)]">Question {idx + 1} of {round.length} · Score {score}</p>
          </div>
          <div className="mt-3 rounded-2xl overflow-hidden border border-[var(--border)] p-2 pb-1 bg-[#0a1f33]">
            <AtlasMap center={center} zoom={center.zoom} pins={pins}
              selectedIndex={mode === "name" ? pins.findIndex((pin) => pin.cca3 === target.cca3) : null}
              highlightCode={mode === "name" || feedback ? target.cca3 : null}
              onSelectPin={(i) => { if (mode === "click") { const c = byCode.get(pins[i]?.cca3 ?? ""); if (c) answer(c); } }}
              onSelectCountry={(code) => { if (mode === "click") { const c = byCode.get(code); if (c) answer(c); } }}
              ariaLabel={`Blank map of ${continent} with no labels`}
              className="h-[50vh] min-h-[330px] w-full rounded-xl" />
          </div>
          {mode === "name" && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {options.map((c) => (
                <button key={c.cca3} type="button" onClick={() => answer(c)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left hover:border-[var(--accent)]">{c.name}</button>
              ))}
            </div>
          )}
          {feedback && (
            <div className="mt-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 flex items-center justify-between gap-3 flex-wrap" role="status">
              <p className="text-sm">{feedback}</p>
              <button type="button" onClick={nextQ} className="rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-semibold px-4 py-2 text-sm">
                {idx + 1 >= round.length ? "See result" : "Next"}
              </button>
            </div>
          )}
        </div>
      )}
      {done && (
        <div className="mt-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 text-center">
          <p className="font-display text-4xl">{score}/{records.length}</p>
          <p className="text-[var(--dim)] mt-1">{score >= 8 ? "Sharp. The stage test is within reach." : score >= 5 ? "Getting there — check your mistake notebook and go again." : "Revise the map, then retry."}</p>
          <p className="text-xs text-[var(--dim)] mt-2" role="status">{saveState === "saving" ? "Saving your round…" : saveState === "device" ? "Saved on this device — it is in your test history and mistake notebook, and will sync when the server accepts it." : "Round saved to your progress and test history."}</p>
          <div className="mt-4 flex justify-center gap-2 flex-wrap">
            <button type="button" onClick={() => start(mode)} className="rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-semibold px-4 py-2 text-sm">Another round</button>
            <button type="button" onClick={() => setRound(null)} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">Change mode</button>
          </div>
        </div>
      )}
    </div>
  );
}

interface TestQ { kind: string; cca3: string; prompt: string; options: string[]; answer: number; explain: string; mapCountry?: Country }
function buildQuestions(pool: Country[], total: number, weakCodes: string[] = [], avoidCodes: string[] = []): TestQ[] {
  const qs: TestQ[] = [];
  const weak = weakCodes.map((code) => byCode.get(code)).filter((c): c is Country => !!c);
  // Rotation: countries the last attempt asked go to the back of the
  // queue, so a retake asks about different countries first (on a small
  // continent some repeat is unavoidable — then the question type differs).
  const avoid = new Set(avoidCodes);
  const fresh = shuffle(pool.filter((c) => !avoid.has(c.cca3)));
  const stale = shuffle(pool.filter((c) => avoid.has(c.cca3)));
  const focus = [...pick(weak, Math.min(weak.length, Math.floor(total / 3))), ...fresh, ...stale];
  const seenCodes = new Set<string>();
  const countries: Country[] = [];
  for (const c of focus) { if (!seenCodes.has(c.cca3)) { seenCodes.add(c.cca3); countries.push(c); } }
  const kinds = ["Capital", "Map identification", "UPSC fact", "Neighbours", "Currency", "India angle"];
  let ki = Math.floor(Math.random() * kinds.length);
  const askedKinds = new Map<string, Set<string>>();
  // Two passes: pass 2 only runs when the continent has fewer countries
  // than questions (South America 12, Oceania 14 vs 15 questions), and
  // asks a different kind of question about the repeated country.
  for (let pass = 0; pass < 2 && qs.length < total; pass++) {
  for (const c of countries) {
    if (qs.length >= total) break;
    let kind = kinds[ki++ % kinds.length] as string;
    if (askedKinds.get(c.cca3)?.has(kind)) kind = kinds[(ki + 2) % kinds.length] as string;
    if (!askedKinds.has(c.cca3)) askedKinds.set(c.cca3, new Set());
    askedKinds.get(c.cca3)?.add(kind);
    if (kind === "Neighbours" && c.neighbours.length < 1) kind = "Capital";
    const others = () => pick(COUNTRIES.filter((x) => x.cca3 !== c.cca3 && x.continent === c.continent).length >= 3
      ? COUNTRIES.filter((x) => x.cca3 !== c.cca3 && x.continent === c.continent)
      : COUNTRIES.filter((x) => x.cca3 !== c.cca3), 3);
    if (kind === "Capital") {
      const cap = c.capital[0] ?? "";
      const opts = shuffle([cap, ...others().map((x) => x.capital[0] ?? "")]);
      if (new Set(opts).size < 4) continue;
      qs.push({ kind, cca3: c.cca3, prompt: `What is the capital of ${c.name}?`, options: opts, answer: opts.indexOf(cap), explain: `${c.name} — capital ${c.capital.join(" · ")}.` });
    } else if (kind === "Map identification") {
      const opts = shuffle([c, ...others()]);
      qs.push({ kind, cca3: c.cca3, prompt: "Which country is highlighted in gold on the map?", options: opts.map((x) => x.name), answer: opts.findIndex((x) => x.cca3 === c.cca3), explain: `That is ${c.name} (${c.continent}), capital ${c.capital.join(" · ")}.`, mapCountry: c });
    } else if (kind === "UPSC fact") {
      const fact = DEEP[c.cca3]?.fact ?? ""; if (!fact) continue;
      const opts = shuffle([c, ...others()]);
      qs.push({ kind, cca3: c.cca3, prompt: `Which country does this describe?\n“${fact}”`, options: opts.map((x) => x.name), answer: opts.findIndex((x) => x.cca3 === c.cca3), explain: `That describes ${c.name}.` });
    } else if (kind === "India angle") {
      const india = DEEP[c.cca3]?.india ?? ""; if (!india) continue;
      const opts = shuffle([c, ...others()]);
      qs.push({ kind, cca3: c.cca3, prompt: `Which country has this India connection?\n“${india}”`, options: opts.map((x) => x.name), answer: opts.findIndex((x) => x.cca3 === c.cca3), explain: `That is ${c.name}.` });
    } else if (kind === "Neighbours") {
      const neighbour = c.neighbours[Math.floor(Math.random() * c.neighbours.length)] ?? "";
      const rest = pick(COUNTRIES.filter((x) => x.name !== neighbour && !c.neighbours.includes(x.name) && x.cca3 !== c.cca3), 3).map((x) => x.name);
      const opts = shuffle([neighbour, ...rest]);
      qs.push({ kind, cca3: c.cca3, prompt: `Which of these countries shares a land border with ${c.name}?`, options: opts, answer: opts.indexOf(neighbour), explain: `${c.name} borders ${c.neighbours.join(", ")}.` });
    } else {
      const cur = c.currencies[0] ?? "";
      const opts = shuffle([cur, ...pick(COUNTRIES.filter((x) => x.cca3 !== c.cca3 && x.currencies[0] !== cur), 3).map((x) => x.currencies[0] ?? "")]);
      if (new Set(opts).size < 4) continue;
      qs.push({ kind, cca3: c.cca3, prompt: `What is the currency of ${c.name}?`, options: opts, answer: opts.indexOf(cur), explain: `${c.name} uses ${c.currencies.join("; ")}.` });
    }
  }
  }
  return shuffle(qs);
}

const TEST_MODES = [...CONTINENTS, "World Final", "Daily"];
function TestView({ preset, data, onDone, saveResult }: { preset: string; data: ProgressData; onDone: () => void; saveResult: (sub: Submission) => Promise<"saved" | "device"> }) {
  const [mode, setMode] = useState(TEST_MODES.includes(preset) ? preset : "Africa");
  const [qs, setQs] = useState<TestQ[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [result, setResult] = useState<{ score: number; percent: number } | null>(null);
  const [saveState, setSaveState] = useState<"saving" | "saved" | "device" | null>(null);
  const lastAttemptCodes = useRef<string[]>([]);
  const startedAt = useRef(0);
  const submitted = useRef(false);
  const isFinal = mode === "World Final";
  const isDaily = mode === "Daily";
  const totalQ = isFinal ? 30 : isDaily ? 10 : 15;
  const minutes = isFinal ? 20 : isDaily ? 5 : 10;

  const submit = (answers: number[]) => {
    if (!qs || submitted.current) return;
    submitted.current = true;
    const records: AnswerRecord[] = qs.map((q, i) => ({
      cca3: q.cca3, correct: answers[i] === q.answer, prompt: q.prompt.slice(0, 600),
      correctAnswer: (q.options[q.answer] ?? "").slice(0, 300),
      userAnswer: (answers[i] !== undefined && answers[i] >= 0 ? (q.options[answers[i]] ?? "") : "Not answered").slice(0, 300),
    }));
    const score = records.filter((r) => r.correct).length;
    setResult({ score, percent: Math.round((score / qs.length) * 100) });
    setSaveState("saving");
    void saveResult({
      clientRef: newClientRef(),
      kind: isFinal ? "world-final" : isDaily ? "daily-test" : "stage-test",
      attemptKind: isFinal ? "world-final" : isDaily ? "daily-test" : `stage-test:${mode}`,
      score, total: qs.length,
      durationSec: Math.round((Date.now() - startedAt.current) / 1000),
      answers: records, createdAt: new Date().toISOString(),
    }).then((state) => { setSaveState(state); onDone(); });
  };

  useEffect(() => {
    if (!qs || result) return;
    const t = setInterval(() => setSecondsLeft((s) => {
      if (s <= 1) { clearInterval(t); submit(chosen); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qs, result, chosen]);

  const attemptKind = isFinal ? "world-final" : isDaily ? "daily-test" : `stage-test:${mode}`;
  const start = () => {
    const pool = isFinal || isDaily ? COUNTRIES : inContinent(mode);
    const weak = isDaily ? [...new Set((data?.mistakes ?? []).filter((m) => !m.resolved && m.cca3).map((m) => m.cca3 as string))] : [];
    // Rotate: prefer countries the previous attempt of this test did not ask.
    const avoid = [...new Set([...lastAsked(attemptKind), ...lastAttemptCodes.current])];
    const built = buildQuestions(pool, totalQ, weak, avoid);
    lastAttemptCodes.current = built.map((q) => q.cca3);
    recordAsked(attemptKind, lastAttemptCodes.current);
    setQs(built);
    setIdx(0); setChosen([]); setSecondsLeft(minutes * 60); setResult(null); setSaveState(null);
    submitted.current = false; startedAt.current = Date.now();
  };
  const q = qs?.[idx];
  const mm = String(Math.floor(secondsLeft / 60)); const ss = String(secondsLeft % 60).padStart(2, "0");
  const center = q?.mapCountry ? (CENTERS[q.mapCountry.continent] as { lat: number; lng: number; zoom: number }) : null;

  return (
    <div>
      <h1 className="font-display text-3xl">{isFinal ? "World Final" : isDaily ? "Daily 5-minute revision" : `${mode} stage test`}</h1>
      <p className="text-sm text-[var(--dim)] mt-1">
        {isFinal ? "30 questions from every continent — capitals, maps, facts, neighbours, currencies, India angles. 20 minutes. 80% = world mastery."
          : isDaily ? "10 mixed questions in 5 minutes, weighted toward your weak places from the mistake notebook."
          : `15 questions on ${mode} — capitals, map identification, UPSC facts, neighbours, currencies, India angles. 10 minutes. `}
        {!isFinal && !isDaily && <b className="text-[var(--gold)]">80% clears the {mode} gate.</b>}
      </p>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Choose test">
        {TEST_MODES.map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} className={chip(mode === m)}
            onClick={() => { setMode(m); setQs(null); setResult(null); setSaveState(null); lastAttemptCodes.current = []; }}>{m === "Daily" ? "Daily 5-min" : m}</button>
        ))}
      </div>
      {!qs && (
        <button type="button" onClick={start} className="mt-5 rounded-full bg-[var(--gold)] text-black font-semibold px-6 py-3">
          Start {isFinal ? "the World Final" : isDaily ? "daily revision" : `the ${mode} test`}
        </button>
      )}
      {qs && !result && q && (
        <div className="mt-4">
          <div className="flex justify-between text-sm text-[var(--dim)]">
            <span>Question {idx + 1} of {qs.length} · {q.kind}</span>
            <span aria-label="Time remaining" className={secondsLeft < 60 ? "text-[var(--danger)] font-semibold" : ""}>{mm}:{ss}</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-[var(--surface2)] overflow-hidden">
            <div className="h-full bg-[var(--gold)] transition-all" style={{ width: `${(idx / qs.length) * 100}%` }} />
          </div>
          <p className="mt-4 font-display text-xl whitespace-pre-line leading-relaxed">{q.prompt}</p>
          {q.mapCountry && center && (
            <div className="mt-3 rounded-2xl overflow-hidden border border-[var(--border)] p-2 pb-1 bg-[#0a1f33]">
              <AtlasMap center={center} zoom={center.zoom}
                pins={[{ label: "Highlighted country", lat: q.mapCountry.lat, lng: q.mapCountry.lng, kind: "chokepoint" }]}
                selectedIndex={0} highlightCode={q.mapCountry.cca3}
                ariaLabel="Map with one country highlighted in gold"
                className="h-[38vh] min-h-[260px] w-full rounded-xl" />
            </div>
          )}
          <div className="mt-3 grid sm:grid-cols-2 gap-2">
            {q.options.map((opt, i) => (
              <button key={opt} type="button" aria-pressed={chosen[idx] === i}
                onClick={() => { const next = [...chosen]; next[idx] = i; setChosen(next); }}
                className={`rounded-xl border px-4 py-3 text-left ${chosen[idx] === i ? "border-[var(--accent)] bg-[var(--surface2)] font-semibold" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                {"ABCD"[i]}. {opt}
              </button>
            ))}
          </div>
          <div className="mt-4 flex justify-between gap-2">
            <button type="button" disabled={idx === 0} onClick={() => setIdx(idx - 1)} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-40">Previous</button>
            {idx + 1 < qs.length
              ? <button type="button" onClick={() => setIdx(idx + 1)} className="rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-semibold px-5 py-2 text-sm">Next</button>
              : <button type="button" onClick={() => submit(chosen)} className="rounded-full bg-[var(--gold)] text-black font-semibold px-5 py-2 text-sm">Submit test</button>}
          </div>
          <p className="mt-2 text-xs text-[var(--dim)]">Answered {chosen.filter((c) => c !== undefined).length} of {qs.length}. Unanswered questions count as wrong.</p>
        </div>
      )}
      {qs && result && (
        <div className="mt-5">
          <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 text-center">
            <p className="font-display text-5xl">{result.percent}%</p>
            <p className="mt-1 text-[var(--dim)]">{result.score} of {qs.length} correct</p>
            {result.percent >= 80
              ? <p className="mt-3 font-semibold text-[var(--accent)]">{isFinal ? "World Final cleared — whole-world mastery. 🏆" : isDaily ? "Daily revision nailed." : `${mode} gate cleared.`} Score saved.</p>
              : <p className="mt-3 font-semibold text-[var(--gold)]">Below 80%. Wrong answers are in your mistake notebook — revise those places and retake.</p>}
            <p className="mt-2 text-xs text-[var(--dim)]" role="status">{saveState === "saving" ? "Saving your test…" : saveState === "device" ? "Saved on this device — this attempt is in your test history and its wrong answers are in your mistake notebook; it will sync when the server accepts it." : "Saved — this attempt is in your test history, wrong answers in your mistake notebook."}</p>
            <button type="button" onClick={start} className="mt-4 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-semibold px-5 py-2.5 text-sm">Retake with new questions</button>
          </div>
          <h2 className="font-display text-2xl mt-6">Review</h2>
          <ol className="mt-3 space-y-2.5">
            {qs.map((qq, i) => {
              const ok = chosen[i] === qq.answer;
              return (
                <li key={i} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4">
                  <p className="text-sm whitespace-pre-line"><b className={ok ? "text-[var(--accent)]" : "text-[var(--danger)]"}>{ok ? "Correct" : "Wrong"}.</b> {qq.prompt}</p>
                  <p className="text-sm text-[var(--dim)] mt-1">Your answer: {chosen[i] !== undefined ? qq.options[chosen[i]] : "Not answered"} · Correct: <b className="text-[var(--text)]">{qq.options[qq.answer]}</b></p>
                  <p className="text-sm mt-1">{qq.explain}</p>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}

type LinkProps = {
  openCountry: (c: Country) => void;
  goPhysical?: (preset?: string) => void;
  goTrade?: (preset?: string) => void;
  goSummitOrg?: (org: string) => void;
  onDone?: () => void;
  saveResult?: (sub: Submission) => Promise<"saved" | "device">;
};

// One verified PYQ in attempt mode with original analysis. Used in the PYQ
// bank and on every clickable thing: country, summit, trade route,
// chokepoint, river, lake, mountain, desert, grassland, Greenland.
function PyqCard({ q, links, onAttempted }: { q: Pyq; links: LinkProps; onAttempted?: (correct: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<"saving" | "saved" | "device" | null>(null);
  const featureName = (id: string) => FEATURES.find((f) => f.id === id)?.name ?? id;
  const routeName = (id: string) =>
    TRADE_ROUTES.find((r) => r.id === id)?.name ?? CHOKEPOINTS.find((c) => c.id === id)?.name ?? id;
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    onAttempted?.(i === q.answer);
    setSaveState("saving");
    const sub: Submission = {
      clientRef: newClientRef(), kind: "pyq", attemptKind: null,
      score: i === q.answer ? 1 : 0, total: 1, durationSec: 0, createdAt: new Date().toISOString(),
      answers: [{ cca3: q.tags[0] ?? null, correct: i === q.answer, prompt: q.question.slice(0, 600), correctAnswer: (q.options[q.answer] ?? "").slice(0, 300), userAnswer: (q.options[i] ?? "").slice(0, 300) }],
    };
    if (links.saveResult) void links.saveResult(sub).then(setSaveState);
    else void api.saveTestResult({ clientRef: sub.clientRef, kind: sub.kind, attemptKind: null, score: sub.score, total: 1, durationSec: 0, answers: sub.answers })
      .then(() => { setSaveState("saved"); links.onDone?.(); }).catch(() => setSaveState("device"));
  };
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-[var(--gold)] px-2.5 py-1 font-bold text-[#231a04]">UPSC Prelims {q.year}</span>
        <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[var(--dim)]">{q.topic}</span>
        <span className="text-[var(--dim)]">Verified PYQ — attempt it</span>
      </div>
      <p className="mt-3 whitespace-pre-line text-base leading-6">{q.question}</p>
      <div className="mt-3 grid gap-2">
        {q.options.map((o, i) => (
          <button key={i} type="button" onClick={() => pick(i)} disabled={picked !== null}
            className={`min-h-11 rounded-xl border px-3 py-2 text-left text-sm ${picked === null ? "border-[var(--border)] bg-[var(--surface2)]" : i === q.answer ? "border-emerald-400 bg-emerald-400/15" : i === picked ? "border-red-400 bg-red-400/15" : "border-[var(--border)] opacity-70"}`}>
            <strong>{"ABCD"[i]}.</strong> {o}{picked !== null && i === q.answer ? " ✓" : picked === i ? " ✗" : ""}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="mt-3 rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6">
          <p className="font-semibold">{picked === q.answer ? "Correct. " : "Not quite. "}Answer: {"ABCD"[q.answer]}</p>
          <p className="text-xs text-[var(--dim)]" role="status">{saveState === "saving" ? "Saving…" : saveState === "saved" ? (picked === q.answer ? "Saved to your progress." : "Saved to your mistake notebook.") : saveState === "device" ? "Saved on this device — it is in your Progress and will sync when the server accepts it." : ""}</p>
          <p className="mt-1"><span className="font-semibold text-[var(--accent)]">Analysis — </span>{q.explanation}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {q.tags.map((t) => byCode.get(t)).filter(Boolean).map((c) => (
              <button key={c!.cca3} type="button" className={chip(false)} onClick={() => links.openCountry(c!)}>{c!.flag} {c!.name}</button>
            ))}
            {(q.features ?? []).map((id) => (
              <button key={id} type="button" className={chip(false)} onClick={() => links.goPhysical?.(id)}>🌍 {featureName(id)}</button>
            ))}
            {(q.orgs ?? []).map((org) => (
              <button key={org} type="button" className={chip(false)} onClick={() => links.goSummitOrg?.(org)}>🏛 {org} summits</button>
            ))}
            {(q.routes ?? []).map((id) => (
              <button key={id} type="button" className={chip(false)} onClick={() => links.goTrade?.(id)}>🚢 {routeName(id)}</button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

// PYQ section for a card. Honest empty state when nothing verified exists;
// practice (children) is always labelled as practice, never as a PYQ.
function PyqSection({ title, pyqs, emptyLabel, links, children }: {
  title: string; pyqs: Pyq[]; emptyLabel: string; links: LinkProps; children?: ReactNode;
}) {
  return (
    <section className="mt-5">
      <h3 className="font-display text-lg font-semibold">🎯 {title} {pyqs.length > 0 && <span className="text-sm text-[var(--gold)]">({pyqs.length} verified)</span>}</h3>
      {pyqs.length > 0 ? (
        <div className="mt-3 grid gap-3">{pyqs.map((q) => <PyqCard key={q.id} q={q} links={links} />)}</div>
      ) : (
        <div className="mt-3 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm leading-6 text-[var(--dim)]">{emptyLabel} The bank grows only with questions cross-checked against the published UPSC paper — nothing here is invented.</p>
          {children}
        </div>
      )}
    </section>
  );
}

// Clearly-labelled practice question generated from bundled data (not a PYQ).
function PracticeCard({ question, options, answer, explain, cca3, links }: {
  question: string; options: string[]; answer: number; explain: string; cca3: string | null; links: LinkProps;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<"saving" | "saved" | "device" | null>(null);
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    setSaveState("saving");
    const sub: Submission = {
      clientRef: newClientRef(), kind: "revision", attemptKind: null,
      score: i === answer ? 1 : 0, total: 1, durationSec: 0, createdAt: new Date().toISOString(),
      answers: [{ cca3, correct: i === answer, prompt: `Practice: ${question}`.slice(0, 600), correctAnswer: (options[answer] ?? "").slice(0, 300), userAnswer: (options[i] ?? "").slice(0, 300) }],
    };
    if (links.saveResult) void links.saveResult(sub).then(setSaveState);
    else void api.saveTestResult({ clientRef: sub.clientRef, kind: sub.kind, attemptKind: null, score: sub.score, total: 1, durationSec: 0, answers: sub.answers })
      .then(() => { setSaveState("saved"); links.onDone?.(); }).catch(() => setSaveState("device"));
  };
  return (
    <div className="mt-3 rounded-xl bg-[var(--surface2)] p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent)]">Practice question — not a PYQ</p>
      <p className="mt-2 text-sm leading-6">{question}</p>
      <div className="mt-2 grid gap-2">
        {options.map((o, i) => (
          <button key={i} type="button" onClick={() => pick(i)} disabled={picked !== null}
            className={`min-h-11 rounded-xl border px-3 py-2 text-left text-sm ${picked === null ? "border-[var(--border)] bg-[var(--surface)]" : i === answer ? "border-emerald-400 bg-emerald-400/15" : i === picked ? "border-red-400 bg-red-400/15" : "border-[var(--border)] opacity-70"}`}>
            <strong>{"ABCD"[i]}.</strong> {o}{picked !== null && i === answer ? " ✓" : picked === i ? " ✗" : ""}
          </button>
        ))}
      </div>
      {picked !== null && <p className="mt-2 text-sm leading-6">{picked === answer ? "Correct. " : "Not quite. "}{explain}</p>}
      {picked !== null && <p className="mt-1 text-xs text-[var(--dim)]" role="status">{saveState === "saving" ? "Saving…" : saveState === "saved" ? (picked === answer ? "Saved to your progress." : "Saved to your mistake notebook.") : saveState === "device" ? "Saved on this device — see Progress; it will sync when the server accepts it." : ""}</p>}
    </div>
  );
}

const seededShuffle = <T,>(arr: T[], seedText: string): T[] => {
  let seed = 0;
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};

function FeaturePractice({ f, links }: { f: GeoFeature; links: LinkProps }) {
  const { question, options, answer, explain } = useMemo(() => {
    if (f.kind === "river" && f.mouth) {
      const wrong = seededShuffle(FEATURES.filter((x) => x.kind === "river" && x.id !== f.id && x.mouth && x.mouth !== f.mouth), f.id)
        .slice(0, 3).map((x) => x.mouth!);
      const opts = seededShuffle([f.mouth, ...wrong], f.id + "m");
      return {
        question: `The ${f.name} finally flows into which of the following?`,
        options: opts, answer: opts.indexOf(f.mouth),
        explain: `The ${f.name} rises in ${f.origin ?? "its source region"} and ends in the ${f.mouth}. Follow the glowing flow line on the map from source to mouth.`,
      };
    }
    const home = f.countries[0]!;
    const wrong = seededShuffle(
      FEATURES.filter((x) => x.kind === f.kind && x.id !== f.id && !x.countries.includes(home)).map((x) => x.countries[0]!),
      f.id,
    ).filter((c, i, a) => a.indexOf(c) === i).slice(0, 3);
    const opts = seededShuffle([home, ...wrong], f.id + "c").map((c) => byCode.get(c)?.name ?? c);
    const homeName = byCode.get(home)?.name ?? home;
    return {
      question: `${f.name} is located mainly in / associated with which of these countries?`,
      options: opts, answer: opts.indexOf(homeName),
      explain: `${f.name} lies in ${f.countries.map((c) => byCode.get(c)?.name ?? c).join(", ")}. ${f.summary}`,
    };
  }, [f]);
  return <PracticeCard question={question} options={options} answer={answer} explain={explain} cca3={f.countries[0] ?? null} links={links} />;
}

const KIND_META: { id: FeatureKind | "all"; label: string; icon: string; color: string }[] = [
  { id: "all", label: "All layers", icon: "🌍", color: "#2dd4bf" },
  { id: "river", label: "Rivers", icon: "〰️", color: "#38bdf8" },
  { id: "lake", label: "Lakes", icon: "💧", color: "#7dd3fc" },
  { id: "mountain", label: "Mountains", icon: "⛰️", color: "#f59e0b" },
  { id: "desert", label: "Deserts", icon: "🏜️", color: "#d4a94e" },
  { id: "grassland", label: "Grasslands", icon: "🌾", color: "#4ade80" },
  { id: "greenland", label: "Greenland", icon: "🧊", color: "#e0f2fe" },
];
const pyqsForFeature = (id: string) => PYQS.filter((q) => (q.features ?? []).includes(id));

// Journey playback for a selected river: source -> countries -> mouth.
function RiverJourney({ f }: { f: GeoFeature }) {
  const stops = useMemo(() => [
    `Source: ${f.origin ?? "—"}`,
    ...f.countries.map((c) => byCode.get(c)?.name ?? c),
    `Mouth: ${f.mouth ?? "—"}`,
  ], [f]);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setProgress((p) => {
      const next = p + 1 / (stops.length * 14);
      if (next >= 1) { setPlaying(false); return 1; }
      return next;
    }), 90);
    return () => clearInterval(t);
  }, [playing, stops.length]);
  const active = Math.min(stops.length - 1, Math.floor(progress * stops.length));
  return (
    <div className="mt-4 rounded-2xl border border-sky-400/40 bg-sky-400/10 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-semibold">▶ River journey — source to mouth</p>
        <button type="button" className={chip(false)} aria-label={playing ? "Pause river journey" : "Play river journey"}
          onClick={() => { if (progress >= 1) setProgress(0); setPlaying((v) => !v); }}>
          {playing ? "⏸ Pause" : progress >= 1 ? "↻ Replay journey" : "▶ Play journey"}
        </button>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface)]" role="progressbar" aria-label="River journey progress" aria-valuenow={Math.round(progress * 100)}>
        <div className="h-full rounded-full bg-sky-400 transition-[width] duration-100" style={{ width: `${progress * 100}%` }} />
      </div>
      <ol className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
        {stops.map((s, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <span className={`rounded-full px-2.5 py-1 ${i === active && (playing || progress > 0) ? "bg-sky-400 font-bold text-[#04263b]" : i < active || progress >= 1 ? "bg-sky-400/25" : "bg-[var(--surface)] text-[var(--dim)]"}`}>{s}</span>
            {i < stops.length - 1 && <span aria-hidden="true" className="text-sky-300">→</span>}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-[var(--dim)]">On the map, the white dots flow along the glowing course from source to mouth.</p>
    </div>
  );
}

function PhysicalView({ preset, openCountry, goTrade, goSummit, goSummitOrg, onDone, saveResult }: {
  preset: string | null;
  openCountry: (c: Country) => void;
  goTrade: (preset?: string) => void;
  goSummit: (id: string) => void;
  goSummitOrg: (org: string) => void;
  onDone: () => void;
  saveResult: LinkProps["saveResult"];
}) {
  const presetFeature = preset && !preset.startsWith("continent:") ? FEATURES.find((f) => f.id === preset) : undefined;
  const [continent, setContinent] = useState<string>(
    presetFeature?.continent ?? (preset?.startsWith("continent:") ? preset.slice(10) : "Africa"),
  );
  const [kind, setKind] = useState<FeatureKind | "all">(presetFeature?.kind ?? "all");
  const [selectedId, setSelectedId] = useState<string>(presetFeature?.id ?? "zambezi");
  const [query, setQuery] = useState("");
  const links: LinkProps = { openCountry, goPhysical: (id) => { const f = FEATURES.find((x) => x.id === id); if (f) { setContinent(f.continent); setKind("all"); setSelectedId(f.id); } }, goTrade, goSummitOrg, onDone, saveResult };
  const inContinent = continent === "World" ? FEATURES : FEATURES.filter((f) => f.continent === continent);
  const visible = inContinent.filter((f) => kind === "all" || f.kind === kind);
  const listed = visible.filter((f) => f.name.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = FEATURES.find((f) => f.id === selectedId) ?? visible[0];
  const focus = CENTERS[continent] ?? { lat: 20, lng: 10, zoom: 2 };
  const hostedSummits = selected ? SUMMITS.filter((x) => selected.countries.includes(x.country)) : [];
  const pickContinent = (c: string) => {
    setContinent(c);
    const first = (c === "World" ? FEATURES : FEATURES.filter((f) => f.continent === c))
      .find((f) => kind === "all" || f.kind === kind);
    if (first) setSelectedId(first.id);
  };
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">Physical geography simulation</h2>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-[var(--dim)]">
        Continent by continent: rivers flow source → mouth, mountains rise as relief markers, and lakes,
        deserts, grasslands and Greenland glow in their own colours. Tap any feature — on the map or in the
        list — and its card opens with the <strong className="text-[var(--text)]">verified PYQs asked on that exact feature</strong>.
        Shapes are bundled approximate learning overlays, so the map works with no external load.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose continent">
        {["World", ...CONTINENTS].map((c) => (
          <button key={c} type="button" onClick={() => pickContinent(c)} aria-pressed={continent === c}
            className={`min-h-11 rounded-full px-4 py-2 text-sm font-semibold ${continent === c ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
            {c} <span className="opacity-75">({c === "World" ? FEATURES.length : FEATURES.filter((f) => f.continent === c).length})</span>
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Choose layer">
        {KIND_META.map((k) => {
          const n = k.id === "all" ? inContinent.length : inContinent.filter((f) => f.kind === k.id).length;
          return (
            <button key={k.id} type="button" aria-pressed={kind === k.id}
              onClick={() => { setKind(k.id); const first = inContinent.find((f) => k.id === "all" || f.kind === k.id); if (first) setSelectedId(first.id); }}
              className={`flex min-h-11 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ${kind === k.id ? "text-[#07182b]" : "border border-[var(--border)] bg-[var(--surface)]"}`}
              style={kind === k.id ? { background: k.color } : undefined}>
              <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full border border-black/30" style={{ background: k.color }} />
              {k.icon} {k.label} ({n})
            </button>
          );
        })}
      </div>
      <div className="mt-3">
        <AtlasMap
          center={{ lat: focus.lat, lng: focus.lng }} zoom={focus.zoom}
          features={visible.map((f) => ({ id: f.id, label: f.name, kind: f.kind, lat: f.lat, lng: f.lng, path: f.path, rx: f.rx, ry: f.ry }))}
          selectedFeatureId={selected?.id ?? null}
          onSelectFeature={(id) => setSelectedId(id)}
          className="h-[420px] w-full sm:h-[480px]"
          ariaLabel={`${continent} physical geography map with ${visible.length} clickable features`}
        />
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--dim)]" aria-label="Map legend">
          {KIND_META.slice(1).map((k) => (
            <li key={k.id} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: k.color }} /> {k.label}
            </li>
          ))}
          <li>White dots = river flow, source → mouth</li>
        </ul>
      </div>
      {(kind === "mountain" || kind === "all") && (
        <section className="mt-5 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4">
          <h3 className="font-display text-lg font-semibold">⛰️ Highest peak of each continent — height comparison</h3>
          <p className="mt-1 text-xs text-[var(--dim)]">Cross-checked heights (official surveys/Britannica, Dec 2026). Tap a peak to open its range.</p>
          <div className="mt-3 grid gap-2">
            {PEAK_LADDER.map((p) => (
              <button key={p.peak} type="button" onClick={() => links.goPhysical?.(p.featureId)}
                className="grid min-h-11 grid-cols-[1fr_auto] items-center gap-x-3 rounded-xl bg-[var(--surface)] px-3 py-2 text-left">
                <span className="text-sm"><strong>{p.peak}</strong> <span className="text-[var(--dim)]">· {p.continent} · {p.note}</span></span>
                <span className="text-sm font-bold text-amber-300">{p.heightM.toLocaleString("en-IN")} m</span>
                <span className="col-span-2 mt-1 block h-2.5 overflow-hidden rounded-full bg-[var(--surface2)]">
                  <span className="block h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-300" style={{ width: `${(p.heightM / 8849) * 100}%` }} />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section>
          <label className="block text-sm font-semibold" htmlFor="feature-search">Find a feature in {continent}</label>
          <input id="feature-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Zambezi, Andes, Sahara…"
            className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base" />
          <div className="mt-3 grid gap-2">
            {listed.length === 0 && <p className="rounded-xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--dim)]">No feature matches “{query}” in this layer. Clear the search or switch layer/continent.</p>}
            {listed.map((f) => {
              const n = pyqsForFeature(f.id).length;
              const meta = KIND_META.find((k) => k.id === f.kind)!;
              return (
                <button key={f.id} type="button" onClick={() => setSelectedId(f.id)} aria-pressed={selected?.id === f.id}
                  className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 text-left ${selected?.id === f.id ? "border-[var(--gold)] bg-[var(--surface2)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                  <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base" style={{ background: `${meta.color}33`, border: `2px solid ${meta.color}` }}>{meta.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{f.name}</span>
                    <span className="block text-xs capitalize text-[var(--dim)]">{f.kind} · {f.continent} · {f.countries.map((c) => byCode.get(c)?.name ?? c).slice(0, 3).join(", ")}{f.countries.length > 3 ? "…" : ""}</span>
                  </span>
                  {n > 0
                    ? <span className="shrink-0 rounded-full bg-[var(--gold)] px-2 py-1 text-xs font-bold text-[#231a04]">🎯 {n} PYQ{n > 1 ? "s" : ""}</span>
                    : <span className="shrink-0 rounded-full border border-[var(--border)] px-2 py-1 text-xs text-[var(--dim)]">practice</span>}
                </button>
              );
            })}
          </div>
        </section>
        <section>
          {selected && (
            <article key={selected.id} className="feature-card-in rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full px-2.5 py-1 font-bold capitalize text-[#07182b]" style={{ background: KIND_META.find((k) => k.id === selected.kind)!.color }}>
                  {KIND_META.find((k) => k.id === selected.kind)!.icon} {selected.kind}
                </span>
                <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[var(--dim)]">{selected.continent}</span>
                {pyqsForFeature(selected.id).length > 0
                  ? <span className="rounded-full bg-[var(--gold)] px-2.5 py-1 font-bold text-[#231a04]">🎯 {pyqsForFeature(selected.id).length} verified PYQ{pyqsForFeature(selected.id).length > 1 ? "s" : ""} below</span>
                  : <span className="rounded-full border border-dashed border-[var(--border)] px-2.5 py-1 text-[var(--dim)]">No verified PYQ yet — practice below</span>}
              </div>
              <h3 className="font-display mt-2 text-3xl font-semibold">{selected.name}</h3>
              <p className="mt-2 leading-7">{selected.summary}</p>
              {selected.kind === "river" && (
                <>
                  <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl bg-[var(--surface2)] p-3"><dt className="text-xs uppercase tracking-wide text-sky-300">Origin / source</dt><dd className="mt-1 text-sm">{selected.origin}</dd></div>
                    <div className="rounded-xl bg-[var(--surface2)] p-3"><dt className="text-xs uppercase tracking-wide text-sky-300">Mouth / flows into</dt><dd className="mt-1 text-sm">{selected.mouth}</dd></div>
                  </dl>
                  <RiverJourney key={selected.id} f={selected} />
                </>
              )}
              <div className="mt-4 rounded-xl bg-[var(--surface2)] p-3 text-sm leading-6">
                <p><span className="font-semibold text-[var(--accent)]">Why it matters for UPSC — </span>{selected.upsc}</p>
                {selected.india && <p className="mt-2"><span className="font-semibold text-[var(--gold)]">India connection — </span>{selected.india}</p>}
              </div>
              <h4 className="mt-4 text-sm font-semibold">{selected.kind === "river" ? "Flows through" : "Lies in / associated countries"} — tap to open the country</h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selected.countries.map((c) => byCode.get(c)).filter(Boolean).map((c) => (
                  <button key={c!.cca3} type="button" className={chip(false)} onClick={() => openCountry(c!)}>{c!.flag} {c!.name}</button>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={chip(false)} onClick={() => goTrade(selected.countries[0])}>🚢 Trade routes & deals of {byCode.get(selected.countries[0]!)?.name ?? "this region"}</button>
                <button type="button" className={chip(false)} onClick={() => goTrade()}>🌐 All transportation routes</button>
                {hostedSummits.slice(0, 3).map((x) => (
                  <button key={x.id} type="button" className={chip(false)} onClick={() => goSummit(x.id)}>🏛 {x.name} ({x.city})</button>
                ))}
                {hostedSummits.length === 0 && <button type="button" className={chip(false)} onClick={() => goSummitOrg("G20")}>🏛 Explore summits</button>}
              </div>
              <PyqSection
                title={`PYQs asked on ${selected.name}`}
                pyqs={pyqsForFeature(selected.id)}
                emptyLabel={`No verified PYQ in the bank yet for this ${selected.kind}.`}
                links={links}
              >
                <FeaturePractice f={selected} links={links} />
              </PyqSection>
            </article>
          )}
        </section>
      </div>
    </div>
  );
}

function PyqView({ onDone, openCountry, goPhysical, goTrade, goSummitOrg, saveResult }: {
  onDone: () => void; openCountry: (c: Country) => void;
  goPhysical: (preset?: string) => void; goTrade: (preset?: string) => void; goSummitOrg: (org: string) => void; saveResult: LinkProps["saveResult"];
}) {
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [continent, setContinent] = useState("All");
  const [topic, setTopic] = useState("All");
  const [year, setYear] = useState("All");
  const topics = ["All", ...Array.from(new Set(PYQS.map((q) => q.topic)))];
  const years = ["All", ...Array.from(new Set(PYQS.map((q) => String(q.year)))).sort().reverse()];
  const list = PYQS.filter((q) =>
    (continent === "All" || q.tags.some((t) => byCode.get(t)?.continent === continent)) &&
    (topic === "All" || q.topic === topic) &&
    (year === "All" || String(q.year) === year));
  const attempted = Object.keys(results).length;
  const correct = Object.values(results).filter(Boolean).length;
  const links: LinkProps = { openCountry, goPhysical, goTrade, goSummitOrg, onDone, saveResult };
  const taggedFeatures = PYQS.filter((q) => (q.features ?? []).length > 0).length;
  const taggedOrgs = PYQS.filter((q) => (q.orgs ?? []).length > 0).length;
  const taggedRoutes = PYQS.filter((q) => (q.routes ?? []).length > 0).length;
  return (
    <div>
      <h1 className="font-display text-3xl">PYQ bank — verified only</h1>
      <p className="text-sm text-[var(--dim)] mt-1">
        {PYQS.length} real UPSC Prelims questions, each cross-checked against published papers/keys (Dec 2026) —
        {" "}{taggedFeatures} tagged to rivers/lakes/mountains/deserts/grasslands, {taggedOrgs} to summits &amp; groupings,
        {" "}{taggedRoutes} to trade routes &amp; chokepoints, and every one to its countries. Click any country, summit,
        route or river anywhere on the site and its PYQs open there too. No invented PYQs — the bank grows only with
        verified additions. Attempt first, analysis after: why the answer is right and why the others are wrong.
      </p>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by continent">
        {["All", ...CONTINENTS].map((ct) => (
          <button key={ct} type="button" aria-pressed={continent === ct} onClick={() => setContinent(ct)} className={chip(continent === ct)}>{ct}</button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <div>
          <label htmlFor="pyq-topic" className="text-xs text-[var(--dim)]">Topic</label>
          <select id="pyq-topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="ml-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] px-2.5 py-1.5 text-sm">
            {topics.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="pyq-year" className="text-xs text-[var(--dim)]">Year</label>
          <select id="pyq-year" value={year} onChange={(e) => setYear(e.target.value)} className="ml-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] px-2.5 py-1.5 text-sm">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        {attempted > 0 && <p className="text-sm self-center" role="status">Attempted {attempted} · Correct {correct}</p>}
      </div>
      <p className="mt-2 text-xs text-[var(--dim)]" role="status">Showing {list.length} of {PYQS.length} PYQs</p>
      {list.length === 0 && <p className="mt-6 text-[var(--dim)]">No verified PYQ matches these filters yet.</p>}
      <div className="mt-4 grid gap-3">
        {list.map((q) => (
          <PyqCard key={q.id} q={q} links={links}
            onAttempted={(ok) => setResults((r) => ({ ...r, [q.id]: ok }))} />
        ))}
      </div>
    </div>
  );
}

const TRADE_CARDS: Record<string, { exports: string; imports: string; partners: string; india: string }> = {
  IND: { exports: "Pharma, gems & jewellery, engineering goods, IT services, refined petroleum", imports: "Crude oil, gold, electronics, coal, fertilisers", partners: "USA, UAE, China, Saudi Arabia, Russia", india: "Home country — every route below is drawn from India's point of view." },
  CHN: { exports: "Electronics, machinery, textiles, steel, solar equipment", imports: "Crude oil, iron ore, soy, semiconductors, copper", partners: "USA, EU, ASEAN, Japan, Korea", india: "India's largest goods-trade partner; large trade deficit for India; electronics and APIs dependence." },
  USA: { exports: "Aircraft, machinery, oil & gas, agriculture, services", imports: "Electronics, autos, machinery, consumer goods", partners: "Canada, Mexico, China, EU, Japan", india: "Top destination for Indian goods and services; major energy supplier too." },
  ARE: { exports: "Crude oil, gas, re-exports, aluminium", imports: "Machinery, gold, electronics, food", partners: "India, China, Saudi Arabia, USA", india: "CEPA since 2022; huge Indian diaspora; key energy and re-export hub." },
  SAU: { exports: "Crude oil, petrochemicals", imports: "Machinery, autos, food, electronics", partners: "China, India, Japan, USA", india: "Major crude supplier; large Indian workforce; strategic partnership." },
  AUS: { exports: "Iron ore, coal, LNG, gold, agriculture", imports: "Machinery, autos, electronics, refined fuel", partners: "China, Japan, Korea, India, USA", india: "ECTA since 2022; critical minerals and education links." },
  BRA: { exports: "Soy, iron ore, crude oil, meat, sugar, coffee", imports: "Machinery, electronics, fertilisers, chemicals", partners: "China, USA, Argentina, EU", india: "BRICS partner; energy, agriculture and defence trade." },
  DEU: { exports: "Autos, machinery, chemicals, pharma", imports: "Energy, electronics, autos, machinery", partners: "USA, China, EU neighbours", india: "India's largest EU trade partner; engineering and green tech." },
  JPN: { exports: "Autos, machinery, electronics, steel", imports: "Oil, LNG, coal, food, electronics", partners: "China, USA, Korea, ASEAN", india: "Major investor in India; infrastructure, autos, Quad partner." },
  SGP: { exports: "Electronics, refined petroleum, chemicals, re-exports", imports: "Electronics, crude oil, machinery", partners: "China, Malaysia, USA, EU", india: "Finance, shipping and defence hub for India's Southeast Asia trade." },
  RUS: { exports: "Oil, gas, coal, metals, grain, fertilisers", imports: "Machinery, electronics, autos, pharma", partners: "China, India, EU (reduced), Türkiye", india: "Major crude and defence supplier; fertiliser and nuclear cooperation." },
  IDN: { exports: "Coal, palm oil, nickel products, gas", imports: "Machinery, electronics, steel, food", partners: "China, USA, Japan, India", india: "Coal and palm oil supplier; ASEAN and maritime partner." },
  QAT: { exports: "LNG, crude oil, petrochemicals, fertilisers", imports: "Machinery, autos, food", partners: "China, India, Japan, Korea", india: "India's top LNG supplier; large Indian community." },
  KOR: { exports: "Semiconductors, autos, ships, steel, batteries", imports: "Oil, gas, electronics, machinery", partners: "China, USA, Vietnam, Japan", india: "CEPA partner; electronics, autos and shipbuilding links." },
  GBR: { exports: "Services, pharma, autos, machinery, gold", imports: "Energy, autos, electronics, food", partners: "USA, EU, China", india: "Services, education and diaspora; FTA concluded 2025." },
  FRA: { exports: "Aircraft, pharma, autos, luxury goods, wine", imports: "Energy, autos, electronics, machinery", partners: "EU, USA, China", india: "Defence, space and nuclear partner; Rafale and Scorpene programmes." },
  ZAF: { exports: "Gold, platinum, coal, autos, fruit", imports: "Oil, machinery, electronics, autos", partners: "China, EU, USA, India", india: "BRICS partner; minerals, autos and pharma trade." },
  NGA: { exports: "Crude oil, gas, cocoa", imports: "Refined fuel, machinery, food, electronics", partners: "India, EU, China, USA", india: "Major African crude supplier to India." },
  VNM: { exports: "Electronics, textiles, footwear, agriculture", imports: "Electronics components, machinery, steel", partners: "USA, China, Korea, Japan", india: "Fast-growing trade; Act East anchor." },
  CAN: { exports: "Oil, gas, autos, agriculture, potash, uranium", imports: "Autos, machinery, electronics, consumer goods", partners: "USA, China, EU", india: "Pulses, fertilisers, education and diaspora links." },
};

// ---- trade route geometry ----
// Route paths are [lng, lat] pairs. The Pacific routes cross the
// antimeridian (±180°); drawn raw, the line would slash across the whole
// map. Unwrap longitudes first, then split the line at the crossing.
function unwrapPath(path: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (const [lng, lat] of path) {
    const prev = out[out.length - 1];
    let l = lng;
    if (prev) { while (l - prev[0] > 180) l -= 360; while (l - prev[0] < -180) l += 360; }
    out.push([l, lat]);
  }
  return out;
}
const normLng = (lng: number) => ((lng + 180) % 360 + 360) % 360 - 180;
function routeSegments(path: [number, number][]): [number, number][][] {
  const u = unwrapPath(path);
  const segments: [number, number][][] = [];
  let current: [number, number][] = [];
  for (let i = 0; i < u.length; i++) {
    const pt = u[i] as [number, number];
    const prev = u[i - 1];
    if (prev && Math.floor((prev[0] + 180) / 360) !== Math.floor((pt[0] + 180) / 360)) {
      const east = pt[0] > prev[0];
      const boundary = east
        ? (Math.floor((prev[0] + 180) / 360) + 1) * 360 - 180
        : Math.floor((prev[0] + 180) / 360) * 360 - 180;
      const t = (boundary - prev[0]) / (pt[0] - prev[0]);
      const latCross = prev[1] + (pt[1] - prev[1]) * t;
      current.push([east ? 180 : -180, latCross]);
      segments.push(current);
      current = [[east ? -180 : 180, latCross]];
    }
    current.push([normLng(pt[0]), pt[1]]);
  }
  if (current.length) segments.push(current);
  return segments.filter((s) => s.length >= 2);
}
function routeCamera(path: [number, number][]) {
  const u = unwrapPath(path);
  const lngs = u.map((p) => p[0]); const lats = u.map((p) => p[1]);
  const span = Math.max(Math.max(...lngs) - Math.min(...lngs), (Math.max(...lats) - Math.min(...lats)) * 1.8);
  const zoom = span > 120 ? 1 : span > 80 ? 2 : span > 40 ? 3 : 4;
  return {
    center: {
      lat: Math.max(-55, Math.min(65, (Math.max(...lats) + Math.min(...lats)) / 2)),
      lng: normLng((Math.max(...lngs) + Math.min(...lngs)) / 2),
    },
    zoom,
  };
}
const CHOKE_SHORT: Record<string, string> = {
  hormuz: "Hormuz", malacca: "Malacca", bab: "Bab-el-Mandeb", suez: "Suez",
  panama: "Panama", gibraltar: "Gibraltar", turkish: "Turkish Straits",
  mozambique: "Mozambique Ch.", danish: "Danish Straits", dover: "Dover",
};

// Journey track under the map: names each leg of the route as the ship
// sails it, with pause/restart. The map itself (AtlasMap) also animates
// ships along the route line; both are drawn locally, no external tiles.
function RouteJourney({ route }: { route: TradeRoute }) {
  const stops = useMemo(() => [
    { label: route.from, short: route.from.split(" (")[0] as string },
    ...route.via.map((v) => {
      const c = CHOKEPOINTS.find((x) => x.id === v);
      return { label: c?.name ?? v, short: CHOKE_SHORT[v] ?? c?.name ?? v };
    }),
    { label: route.to, short: route.to.split(" (")[0] as string },
  ], [route]);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setProgress((p) => (p >= 1 ? 0 : p + 0.0025)), 50);
    return () => clearInterval(t);
  }, [playing]);
  const legs = stops.length - 1;
  const legIdx = Math.min(legs - 1, Math.floor(progress * legs));
  const pct = Math.round(progress * 100);
  return (
    <div className="mt-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm">
          <b className="text-[var(--gold)]">Ship sailing:</b> {stops[legIdx]?.short} → {stops[legIdx + 1]?.short}
          <span className="text-[var(--dim)]"> · {route.commodity} · {pct}% of route</span>
        </p>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setPlaying(!playing)} aria-pressed={playing}
            className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm hover:border-[var(--accent)]">
            {playing ? "Pause ship" : "Sail ship"}
          </button>
          <button type="button" onClick={() => setProgress(0)}
            className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm hover:border-[var(--accent)]">
            Restart
          </button>
        </div>
      </div>
      <div className="relative mt-7 mx-2" role="progressbar" aria-label="Ship journey progress"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="h-1.5 rounded-full bg-[var(--surface2)]" />
        <div className="absolute left-0 top-0 h-1.5 rounded-full bg-[var(--accent)]" style={{ width: `${progress * 100}%` }} />
        {stops.map((s, i) => (
          <span key={`${s.label}-${i}`} aria-hidden="true"
            className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--bg)] ${i === 0 || i === stops.length - 1 ? "h-3 w-3 bg-[var(--accent)]" : "h-3.5 w-3.5 bg-[var(--gold)]"}`}
            style={{ left: `${(i / legs) * 100}%` }} />
        ))}
        <span aria-hidden="true" className="absolute -top-6 -translate-x-1/2 text-[var(--gold)]" style={{ left: `${progress * 100}%` }}>
          <svg width="26" height="18" viewBox="0 0 26 18" fill="currentColor" aria-hidden="true">
            <path d="M13 0 L13 9 L20 9 Z M11 2 L11 9 L5 9 Z M2 11 L24 11 L20.5 16.5 L5.5 16.5 Z" />
          </svg>
        </span>
      </div>
      <div className="mt-2.5 flex">
        {stops.map((s, i) => (
          <span key={`${s.label}-${i}`}
            className={`flex-1 text-[11px] leading-tight ${i === 0 ? "text-left" : i === stops.length - 1 ? "text-right" : "text-center"} ${i === legIdx + 1 ? "text-[var(--gold)] font-semibold" : "text-[var(--dim)]"}`}>
            {s.short}
          </span>
        ))}
      </div>
    </div>
  );
}

function TradeView({ preset, openCountry, goPhysical, onDone, saveResult }: {
  preset: string | null; openCountry: (c: Country) => void;
  goPhysical: (preset?: string) => void; onDone: () => void; saveResult: LinkProps["saveResult"];
}) {
  const [routeId, setRouteId] = useState(
    TRADE_ROUTES.some((r) => r.id === preset) ? preset! : (TRADE_ROUTES[2]?.id ?? ""));
  const [closedId, setClosedId] = useState<string | null>(
    CHOKEPOINTS.some((c) => c.id === preset) ? preset : null);
  const [tradeCode, setTradeCode] = useState(byCode.has(preset ?? "") ? preset! : "IND");
  const links: LinkProps = { openCountry, goPhysical, onDone, saveResult };
  const [blockCode, setBlockCode] = useState("RUS");
  const chokepointsRef = useRef<HTMLHeadingElement>(null);
  const route = TRADE_ROUTES.find((r) => r.id === routeId) ?? TRADE_ROUTES[0];
  const camera = useMemo(
    () => (route ? routeCamera(route.path) : { center: { lat: 18, lng: 30 }, zoom: 2 }),
    [route],
  );
  const pins = useMemo<AtlasPin[]>(() => {
    if (!route) return [];
    const first = route.path[0] as [number, number];
    const last = route.path[route.path.length - 1] as [number, number];
    return [
      { label: route.from, lat: first[1], lng: first[0], kind: "endpoint" },
      ...route.via.flatMap((v): AtlasPin[] => {
        const c = CHOKEPOINTS.find((x) => x.id === v);
        return c ? [{ label: CHOKE_SHORT[v] ?? c.name, lat: c.lat, lng: c.lng, kind: "chokepoint" }] : [];
      }),
      { label: route.to, lat: last[1], lng: last[0], kind: "endpoint" },
    ];
  }, [route]);
  const segments = useMemo(() => (route ? routeSegments(route.path) : []), [route]);
  if (!route) return null;
  const closed = CHOKEPOINTS.find((c) => c.id === closedId) ?? null;
  const card = TRADE_CARDS[tradeCode];
  const tradeCountry = byCode.get(tradeCode);
  return (
    <div>
      <h1 className="font-display text-3xl">Trade simulation — straits se duniya</h1>
      <p className="text-sm text-[var(--dim)] mt-1">Pick a route: ships sail the gold line through the chokepoints on the map, and the journey track below names each leg. Tap a gold pin to simulate closing that chokepoint. Every quantity shows its source and year — where we could not verify a figure, it says “not yet sourced” instead of guessing.</p>
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Choose trade route">
        {TRADE_ROUTES.map((r) => (
          <button key={r.id} type="button" aria-pressed={routeId === r.id} onClick={() => setRouteId(r.id)} className={chip(routeId === r.id)}>{r.name}</button>
        ))}
      </div>
      <div className="mt-3 rounded-2xl overflow-hidden border border-[var(--border)] p-2 pb-1 bg-[#0a1f33]">
        <AtlasMap center={camera.center} zoom={camera.zoom} pins={pins} showLabels
          routeSegments={segments}
          onSelectPin={(i) => {
            if (i === 0 || i === pins.length - 1) return;
            const viaId = route.via[i - 1];
            if (viaId) {
              setClosedId(viaId);
              chokepointsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }}
          ariaLabel={`Trade route map: ${route.name}, ${route.from} to ${route.to}`}
          className="h-[48vh] min-h-[320px] w-full rounded-xl" />
      </div>
      <RouteJourney key={route.id} route={route} />
      <div className="mt-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4">
        <p className="font-display text-xl">{route.name} <span className="text-sm text-[var(--gold)]">· {route.commodity}</span></p>
        <p className="text-sm mt-1">{route.from} → {route.to}{route.via.length > 0 && <> · via {route.via.map((v) => CHOKEPOINTS.find((c) => c.id === v)?.name ?? v).join(", ")}</>}</p>
        <p className="text-sm text-[var(--dim)] mt-1 leading-relaxed">{route.note}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={chip(false)} onClick={() => goPhysical()}>〰️ Rivers · ⛰️ Mountains · 🏜️ Deserts simulation</button>
        </div>
        <PyqSection title={`PYQs asked on this route`} links={links}
          pyqs={PYQS.filter((q) => (q.routes ?? []).includes(route.id) || route.via.some((v) => (q.routes ?? []).includes(v)))}
          emptyLabel="No verified PYQ in the bank yet for this exact route." />
      </div>

      <h2 ref={chokepointsRef} className="font-display text-2xl mt-8 scroll-mt-4">Chokepoints — “what if it closes?”</h2>
      <p className="text-sm text-[var(--dim)] mt-1">Tap a chokepoint to simulate its closure and see who is affected, including India.</p>
      <div className="mt-3 grid sm:grid-cols-2 gap-2.5">
        {CHOKEPOINTS.map((c) => (
          <article key={c.id} className={`rounded-xl bg-[var(--surface)] border p-4 ${closedId === c.id ? "border-[var(--danger)]" : "border-[var(--border)]"}`}>
            <div className="flex justify-between gap-2 flex-wrap">
              <h3 className="font-display text-lg">{c.name}
                {PYQS.some((q) => (q.routes ?? []).includes(c.id)) && (
                  <span className="ml-2 align-middle rounded-full bg-[var(--gold)] px-2 py-0.5 text-xs font-bold text-[#231a04]">
                    🎯 {PYQS.filter((q) => (q.routes ?? []).includes(c.id)).length} PYQ{PYQS.filter((q) => (q.routes ?? []).includes(c.id)).length > 1 ? "s" : ""}
                  </span>)}
              </h3>
              <button type="button" aria-pressed={closedId === c.id} onClick={() => setClosedId(closedId === c.id ? null : c.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${closedId === c.id ? "bg-[var(--danger)] text-black" : "border border-[var(--danger)] text-[var(--danger)]"}`}>
                {closedId === c.id ? "Reopen it" : "Close it"}
              </button>
            </div>
            <p className="text-xs text-[var(--dim)] mt-0.5">{c.connects}</p>
            <p className="text-sm mt-1.5 leading-relaxed">{c.carries}</p>
            <p className="text-sm mt-1.5">{c.figure
              ? <span className="text-[var(--accent)] font-semibold">{c.figure}</span>
              : <span className="text-[var(--gold)] font-semibold">Quantity not yet sourced — shown qualitatively only.</span>}</p>
            {closedId === c.id && (
              <div className="mt-2.5 rounded-lg bg-[var(--surface2)] p-3 text-sm leading-relaxed" role="status">
                <p><b className="text-[var(--danger)]">If {c.name} closes:</b> {c.closure}</p>
                <p className="mt-1.5"><b className="text-[var(--gold)]">India's exposure:</b> {c.india}</p>
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {c.tags.map((t) => { const cc = byCode.get(t); return cc ? (
                <button key={t} type="button" onClick={() => openCountry(cc)} className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">{cc.flag} {cc.name}</button>
              ) : null; })}
            </div>
            {closedId === c.id && (
              <PyqSection title={`PYQs asked on ${c.name}`} links={links}
                pyqs={PYQS.filter((q) => (q.routes ?? []).includes(c.id))}
                emptyLabel={`No verified PYQ in the bank yet for ${c.name}.`} />
            )}
          </article>
        ))}
      </div>
      {closed && <p className="mt-3 text-sm" role="status">Simulating closure of <b>{closed.name}</b> — see its card above for affected flows and India's exposure.</p>}

      <h2 className="font-display text-2xl mt-8">Country trade cards</h2>
      <p className="text-sm text-[var(--dim)] mt-1">Qualitative top exports/imports/partners for major traders — no invented values or rankings.</p>
      <label htmlFor="trade-country" className="sr-only">Choose a country for its trade card</label>
      <select id="trade-country" value={tradeCode} onChange={(e) => setTradeCode(e.target.value)}
        className="mt-2 w-full sm:w-80 rounded-xl bg-[var(--surface)] border border-[var(--border)] px-3 py-2.5">
        {COUNTRIES.map((c) => <option key={c.cca3} value={c.cca3}>{c.name}</option>)}
      </select>
      {tradeCountry && (
        <div className="mt-3 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4">
          <p className="font-display text-xl">{tradeCountry.flag} {tradeCountry.name}</p>
          {card ? (
            <dl className="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <div><dt className="text-[var(--dim)] text-xs">Top exports (qualitative)</dt><dd>{card.exports}</dd></div>
              <div><dt className="text-[var(--dim)] text-xs">Top imports (qualitative)</dt><dd>{card.imports}</dd></div>
              <div><dt className="text-[var(--dim)] text-xs">Major partners</dt><dd>{card.partners}</dd></div>
              <div><dt className="text-[var(--dim)] text-xs">Trade with India</dt><dd>{card.india}</dd></div>
            </dl>
          ) : (
            <div className="mt-2 text-sm space-y-1.5">
              <p>{DEEP[tradeCode]?.fact}</p>
              <p><b className="text-[var(--accent)]">India angle:</b> {DEEP[tradeCode]?.india}</p>
              <p className="text-[var(--gold)] font-semibold">Detailed trade card not yet sourced for {tradeCountry.name} — no figures guessed.</p>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={chip(false)} onClick={() => openCountry(tradeCountry)}>Open {tradeCountry.name} card + its PYQs</button>
            <button type="button" className={chip(false)} onClick={() => goPhysical(`continent:${tradeCountry.continent}`)}>🌍 {tradeCountry.continent} physical simulation</button>
          </div>
          <PyqSection title={`PYQs asked on ${tradeCountry.name}`} links={links}
            pyqs={PYQS.filter((q) => q.tags.includes(tradeCountry.cca3))}
            emptyLabel={`No verified PYQ in the bank yet tagged to ${tradeCountry.name}.`} />
        </div>
      )}


      <h2 className="font-display text-2xl mt-8">What if this country stops trade with India?</h2>
      <p className="text-sm text-[var(--dim)] mt-1">Pick a partner and block its trade with India. This is <b>scenario analysis</b>, not sourced data: effects are qualitative and defensible, and no percentages or price predictions are claimed. Quantities are labelled not-sourced rather than guessed.</p>
      <label htmlFor="block-country" className="sr-only">Choose a country to block trade with India</label>
      <select id="block-country" value={blockCode} onChange={(e) => setBlockCode(e.target.value)}
        className="mt-2 w-full sm:w-80 rounded-xl bg-[var(--surface)] border border-[var(--border)] px-3 py-2.5">
        {TRADE_BLOCKADES.map((b) => { const c = byCode.get(b.cca3); return c ? <option key={b.cca3} value={b.cca3}>{c.name}</option> : null; })}
      </select>
      {(() => {
        const b = TRADE_BLOCKADES.find((x) => x.cca3 === blockCode);
        const c = byCode.get(blockCode);
        if (!b || !c) return null;
        const cards: [string, string[]][] = [
          ["India's imports hit", b.importsHit],
          ["India's exports hit", b.exportsHit],
          ["Sectors & prices exposed", b.sectors],
          ["Who could fill the gap", b.alternatives],
        ];
        return (
          <div className="mt-3">
            <div className="rounded-2xl bg-[var(--surface)] border border-[var(--danger)] p-4">
              <p className="font-display text-xl">🚫 {c.flag} {c.name} ↔ India trade blocked
                <span className={`ml-2 align-middle rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.severity === "High" ? "bg-[var(--danger)] text-black" : "bg-[var(--gold)] text-black"}`}>{b.severity} impact</span>
              </p>
              <p className="text-sm text-[var(--dim)] mt-1">Scenario analysis — qualitative effects only. Trade values/percentages: <span className="text-[var(--gold)] font-semibold">not yet sourced</span>, so none are shown.</p>
              <p className="text-sm mt-2"><b className="text-[var(--gold)]">Routes &amp; chokepoints involved:</b> {b.routes}</p>
              <button type="button" onClick={() => openCountry(c)} className="mt-2 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs hover:border-[var(--accent)]">Open {c.name} on the map</button>
            </div>
            <div className="mt-2.5 grid sm:grid-cols-2 gap-2.5">
              {cards.map(([title, items]) => (
                <article key={title} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4">
                  <h3 className="font-display text-lg text-[var(--gold)]">{title}</h3>
                  <ul className="mt-2 space-y-1.5 text-sm list-disc pl-5 leading-relaxed">
                    {items.map((it) => <li key={it}>{it}</li>)}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        );
      })()}

      <h2 className="font-display text-2xl mt-8">Continent trade cycles</h2>
      <div className="mt-3 grid sm:grid-cols-2 gap-2.5">
        {[
          ["Asia", "Manufactures and electronics flow out (China, Korea, Vietnam, India services); energy and raw materials flow in from the Gulf, Australia and Africa through Malacca and Hormuz."],
          ["Europe", "High-value machinery, autos and pharma out; energy, electronics and consumer goods in, mostly through Rotterdam, Antwerp, Hamburg and the Mediterranean."],
          ["North America", "USA exports energy, aircraft, agriculture and services; imports manufactures. Canada supplies resources, Mexico supplies autos and electronics to the USA."],
          ["South America", "Soy, iron ore, copper, lithium and oil flow to Asia and Europe; machinery, fertilisers and electronics flow back."],
          ["Africa", "Oil, gas, cobalt, gold, cocoa and phosphates flow out; refined fuel, machinery and food flow in. India is a major buyer of African energy and minerals."],
          ["Oceania", "Australia exports iron ore, coal, LNG and lithium to Asia; imports machinery, autos and electronics. Pacific islands depend on imports and remittances."],
        ].map(([name, note]) => (
          <article key={name} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4">
            <h3 className="font-display text-lg text-[var(--gold)]">{name}</h3>
            <p className="text-sm mt-1 leading-relaxed">{note}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function streakDays(data: ProgressData): number {
  const days = new Set<string>();
  for (const a of data?.attempts ?? []) days.add(a.createdAt.slice(0, 10));
  for (const o of data?.opinions ?? []) days.add(o.createdAt.slice(0, 10));
  let streak = 0;
  const d = new Date();
  if (!days.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (days.has(d.toISOString().slice(0, 10))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

function NewsStoryBody({ story, openCountry, goTrade, goSummitOrg }: {
  story: NewsStory; openCountry: (c: Country) => void;
  goTrade: (preset?: string) => void; goSummitOrg: (org: string) => void;
}) {
  const block = (title: string, paras: string[]) => (
    <div className="mt-4">
      <h3 className="text-xs font-bold tracking-wide text-[var(--gold)]">{title}</h3>
      {paras.map((t, i) => <p key={i} className="mt-1.5 text-sm leading-relaxed">{t}</p>)}
    </div>
  );
  return (
    <div className="border-t border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 feature-card-in">
      {block("WHAT HAPPENED", story.whatHappened)}
      {block("BACKGROUND — HOW WE GOT HERE", story.background)}
      <div className="mt-4">
        <h3 className="text-xs font-bold tracking-wide text-[var(--gold)]">THE ARGUMENT — BOTH SIDES</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {story.arguments.map((a) => (
            <div key={a.side} className="rounded-xl bg-[var(--surface2)] p-3.5">
              <p className="text-sm font-semibold">{a.side}</p>
              <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed list-disc pl-4">
                {a.points.map((pt) => <li key={pt}>{pt}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-[var(--accent)] p-3.5">
        <h3 className="text-xs font-bold tracking-wide text-[var(--accent)]">PRELIMS FACTS — NOTE THESE</h3>
        <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed list-disc pl-4">
          {story.prelims.map((f) => <li key={f}>{f}</li>)}
        </ul>
      </div>
      <div className="mt-3 rounded-xl bg-[var(--surface2)] p-3.5">
        <h3 className="text-xs font-bold tracking-wide text-[var(--gold)]">MAINS ANGLE</h3>
        <p className="mt-1.5 text-sm leading-relaxed">{story.mains}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {story.countries.map((code) => byCode.get(code)).filter(Boolean).map((c) => (
          <button key={c!.cca3} type="button" className={chip(false)} onClick={() => openCountry(c!)}>{c!.flag} {c!.name} on the map</button>
        ))}
        <button type="button" className={chip(false)} onClick={() => goTrade()}>🚢 Trade simulation</button>
        {story.id.includes("brics") && <button type="button" className={chip(false)} onClick={() => goSummitOrg("BRICS")}>🏛 BRICS summits</button>}
        {story.id.includes("india-us") && <button type="button" className={chip(false)} onClick={() => goSummitOrg("G20")}>🏛 G20 summits</button>}
      </div>
      <p className="mt-3 text-xs text-[var(--dim)]">
        Source: <a href={story.sourceUrl} target="_blank" rel="noreferrer" className="text-[var(--accent)] underline">{story.sourceLabel}</a>
        {" "}· Event date {story.date} · verified {NEWS_VERIFIED}
      </p>
    </div>
  );
}

function DailyView({ data, onDone, openCountry, goDailyTest, goTrade, goSummitOrg }: {
  data: ProgressData; onDone: () => void; openCountry: (c: Country) => void; goDailyTest: () => void;
  goTrade: (preset?: string) => void; goSummitOrg: (org: string) => void;
}) {
  const [openStoryId, setOpenStoryId] = useState<string | null>(null);
  const dayIndex = Math.floor(Date.now() / 86400000) % DAILY_PROMPTS.length;
  const prompt = DAILY_PROMPTS[dayIndex] as (typeof DAILY_PROMPTS)[number];
  const promptId = `daily-${new Date().toISOString().slice(0, 10)}-${prompt.cca3}`;
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showOutline, setShowOutline] = useState(false);
  const words = body.trim() === "" ? 0 : body.trim().split(/\s+/).length;
  const savedToday = (data?.opinions ?? []).filter((o) => o.promptId === promptId);
  const place = byCode.get(prompt.cca3);
  const weak = [...(data?.mistakes ?? [])].filter((m) => !m.resolved).reverse().slice(0, 6);
  const save = useMutation({
    mutationFn: () => api.saveOpinion({ promptId, cca3: prompt.cca3, prompt: prompt.prompt, body: body.trim() }),
    onSuccess: () => { setShowOutline(true); setBody(""); onDone(); },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save. Try again."),
  });
  const submit = () => {
    if (words < 30) { setError(`Write at least 30 words (aim ~150). You have ${words}.`); return; }
    setError(null); save.mutate();
  };
  return (
    <div>
      <h1 className="font-display text-3xl">Daily — opinion, revision, streak</h1>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {[["Day streak", `${streakDays(data)}`], ["Answers saved", `${data?.opinions.length ?? 0}`], ["To revise", `${(data?.mistakes ?? []).filter((m) => !m.resolved).length}`]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3 text-center">
            <p className="font-display text-3xl">{v}</p><p className="text-xs text-[var(--dim)]">{k}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-2xl bg-[var(--surface)] border border-[var(--gold)] p-5">
        <p className="text-xs font-semibold text-[var(--gold)] tracking-wide">TODAY'S MAINS PROMPT · {prompt.place.toUpperCase()}</p>
        <p className="font-display text-xl mt-2 leading-relaxed">{prompt.prompt}</p>
        {place && <button type="button" onClick={() => openCountry(place)} className="mt-2 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs hover:border-[var(--accent)]">{place.flag} Open {place.name} on the map first</button>}
        <label htmlFor="opinion-body" className="block text-sm mt-4">Your answer (~150 words)</label>
        <textarea id="opinion-body" {...FIELDS.saveOpinion.body} value={body} onChange={(e) => setBody(e.target.value)} rows={7}
          placeholder="Structure it like a Mains answer: context, 3-4 points, India's interest, way forward…"
          className="mt-1.5 w-full rounded-xl bg-[var(--surface2)] border border-[var(--border)] px-4 py-3 outline-none focus:border-[var(--accent)]" />
        <div className="mt-2 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-[var(--dim)]" role="status">{words} words · target ~150</p>
          <button type="button" onClick={submit} disabled={save.isPending} className="rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-semibold px-5 py-2.5 text-sm disabled:opacity-50">
            {save.isPending ? "Saving…" : "Submit answer"}
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-[var(--danger)]" role="alert">{error}</p>}
        {(showOutline || savedToday.length > 0) && (
          <div className="mt-4 rounded-xl bg-[var(--surface2)] p-4" role="status">
            <p className="text-xs font-semibold text-[var(--accent)] tracking-wide">MODEL OUTLINE — COMPARE WITH YOUR ANSWER</p>
            <ul className="mt-2 space-y-1.5 text-sm list-disc pl-5">
              {prompt.outline.map((o) => <li key={o}>{o}</li>)}
            </ul>
          </div>
        )}
        {savedToday.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-semibold">Your saved answer{savedToday.length > 1 ? "s" : ""} today</p>
            {savedToday.map((o) => (
              <div key={o.id} className="mt-2 rounded-xl border border-[var(--border)] p-3.5 text-sm">
                <p className="whitespace-pre-line leading-relaxed">{o.body}</p>
                <p className="text-xs text-[var(--dim)] mt-1.5">{o.wordCount} words · {new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5">
        <h2 className="font-display text-2xl">Spaced revision — weak places resurface</h2>
        <p className="text-sm text-[var(--dim)] mt-1">Your oldest unresolved mistakes come back first. Revise the place, then take the daily test — it is weighted toward these.</p>
        {weak.length === 0
          ? <p className="mt-3 text-sm">Nothing to revise — your mistake notebook is clear. Take a test to find new weak spots.</p>
          : <ul className="mt-3 space-y-2">{weak.map((m) => {
              const c = m.cca3 ? byCode.get(m.cca3) : undefined;
              return <li key={m.id} className="rounded-xl border border-[var(--border)] p-3.5 text-sm">
                <p className="whitespace-pre-line">{m.prompt}</p>
                <p className="mt-1">Correct: <b className="text-[var(--accent)]">{m.correctAnswer}</b> · you said {m.userAnswer}</p>
                {c && <button type="button" onClick={() => openCountry(c)} className="mt-2 rounded-full border border-[var(--border)] px-3 py-1 text-xs hover:border-[var(--accent)]">Revise {c.name}</button>}
              </li>;
            })}</ul>}
        <button type="button" onClick={goDailyTest} className="mt-4 rounded-full bg-[var(--gold)] text-black font-semibold px-5 py-2.5 text-sm">Daily 5-minute test</button>
      </section>


      <section className="mt-6 rounded-2xl bg-[var(--surface)] border border-[var(--gold)] p-5">
        <h2 className="font-display text-2xl">📰 Geopolitics today — the full story</h2>
        <p className="text-sm text-[var(--dim)] mt-1">Real, verified developments, explained like a teacher: what happened, the background, both sides of the argument, and exactly why UPSC cares. No live feed is connected — this set was last verified {NEWS_VERIFIED}, and every story shows its date and source. Tap a story to open it.</p>
        <div className="mt-4 space-y-3">
          {NEWS_STORIES.map((story) => {
            const open = openStoryId === story.id;
            return (
              <article key={story.id} className={`rounded-2xl border ${open ? "border-[var(--gold)]" : "border-[var(--border)]"} bg-[var(--surface2)] overflow-hidden`}>
                <button type="button" aria-expanded={open} onClick={() => setOpenStoryId(open ? null : story.id)}
                  className="w-full text-left p-4">
                  <span className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[var(--gold)] px-2.5 py-1 font-bold text-[#231a04]">{story.date}</span>
                    <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[var(--dim)]">{story.tag}</span>
                    <span className="ml-auto text-[var(--accent)] font-semibold">{open ? "Close story ▲" : "Read the story ▼"}</span>
                  </span>
                  <span className="mt-2 block font-display text-xl leading-snug">{story.title}</span>
                  <span className="mt-1 block text-sm text-[var(--dim)] leading-relaxed">{story.hook}</span>
                </button>
                {open && <NewsStoryBody story={story} openCountry={openCountry} goTrade={goTrade} goSummitOrg={goSummitOrg} />}
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5">
        <h2 className="font-display text-2xl">Why in news — recurring themes</h2>
        <p className="text-sm text-[var(--dim)] mt-1">No live news feed is connected, so nothing here pretends to be today's news. Last verified: 24 Dec 2026. These are the recurring places-in-news themes UPSC keeps returning to — revise the place, and current affairs will stick to the map.</p>
        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed">
          {[
            ["Red Sea & Bab-el-Mandeb", "Shipping attacks and diversions around the Cape of Good Hope raised freight costs — EIA oil flows through Bab-el-Mandeb fell from 9.3 (2023) to 4.1 million b/d (2024).", "YEM"],
            ["Panama Canal drought", "Low Gatun Lake levels restricted transits, showing how rainfall governs a lock canal.", "PAN"],
            ["Black Sea grain", "Ukrainian grain and fertiliser exports through the Turkish Straits link war, food prices and the Montreux Convention.", "UKR"],
            ["South China Sea", "Island disputes and freedom of navigation in a sea carrying a large share of world trade.", "PHL"],
            ["Arctic routes", "Melting sea ice opens the Northern Sea Route along Russia's Arctic coast, with strategic and environmental stakes.", "RUS"],
          ].map(([title, note, code]) => {
            const c = byCode.get(code as string);
            return <li key={title as string}><b className="text-[var(--gold)]">{title}.</b> {note}
              {c && <button type="button" onClick={() => openCountry(c)} className="ml-2 rounded-full border border-[var(--border)] px-2.5 py-0.5 text-xs hover:border-[var(--accent)]">{c.flag} {c.name}</button>}
            </li>;
          })}
        </ul>
      </section>

      {(data?.opinions.length ?? 0) > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-2xl">Past answers</h2>
          <ul className="mt-3 space-y-2.5">
            {(data?.opinions ?? []).slice(0, 10).map((o) => (
              <li key={o.id} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 text-sm">
                <p className="font-semibold">{o.prompt}</p>
                <p className="mt-1.5 whitespace-pre-line leading-relaxed text-[var(--text)]/90">{o.body}</p>
                <p className="text-xs text-[var(--dim)] mt-1.5">{o.wordCount} words · {new Date(o.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ProgressView({ data, loading, onDone, openCountry, onPendingResolved, onResetLocal }: {
  data: ProgressData; loading: boolean; onDone: () => void; openCountry: (c: Country) => void;
  onPendingResolved: (ref: string, answerIndex: number, resolved: boolean) => void;
  onResetLocal: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const resolve = useMutation({
    mutationFn: (a: { id: number; resolved: boolean }) => api.resolveMistake(a),
    onSuccess: () => { setActionError(null); onDone(); },
    onError: (e) => setActionError(e instanceof Error ? `Could not update on the server: ${e.message}` : "Could not update. Try again."),
  });
  const reset = useMutation({
    mutationFn: () => api.resetProgress({}),
    onSuccess: () => { setConfirmReset(false); onResetLocal(); onDone(); },
    onError: (e) => setActionError(e instanceof Error ? `Reset failed on the server: ${e.message}. Your on-device progress is untouched.` : "Reset failed. Try again."),
  });
  if (loading) return <p className="text-[var(--dim)]">Loading your progress…</p>;
  const mastery = new Map((data?.mastery ?? []).map((m) => [m.cca3, m]));
  const counts = { mastered: 0, tested: 0, seen: 0 };
  for (const m of mastery.values()) { if (m.state in counts) counts[m.state as keyof typeof counts]++; }
  const mistakes = data?.mistakes ?? [];
  const open = mistakes.filter((m) => !m.resolved);
  const label = (kind: string) =>
    kind === "world-final" ? "World Final" : kind === "daily-test" ? "Daily 5-min test"
    : kind.startsWith("stage-test:") ? `${kind.slice(11)} stage test`
    : kind === "stage-test" ? "Africa stage test"
    : kind.startsWith("blank-map:") ? `Blank map (${kind.slice(10)})`
    : kind === "blank-map" ? "Blank-map round" : kind;
  return (
    <div>
      <h1 className="font-display text-3xl">Your progress</h1>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {[["Mastered", counts.mastered], ["Tested", counts.tested], ["Seen", counts.seen]].map(([k, v]) => (
          <div key={k as string} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3 text-center">
            <p className="font-display text-3xl">{v as number}</p><p className="text-xs text-[var(--dim)]">{k as string} of {COUNTRIES.length} countries</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-[var(--dim)]">Mastered = at least 3 correct answers with 75%+ accuracy for that country. Day streak: {streakDays(data)}.</p>
      <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {CONTINENTS.map((ct) => {
          const list = inContinent(ct);
          const m = list.filter((c) => mastery.get(c.cca3)?.state === "mastered").length;
          return (
            <div key={ct} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3.5">
              <p className="font-display text-lg">{ct}</p>
              <p className="text-sm text-[var(--dim)]">{m}/{list.length} mastered</p>
              <div className="mt-2 h-2 rounded-full bg-[var(--surface2)] overflow-hidden">
                <div className="h-full bg-[var(--accent)]" style={{ width: `${(m / list.length) * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="font-display text-2xl mt-7">Test history</h2>
      {(data?.attempts.length ?? 0) === 0
        ? <p className="mt-2 text-sm text-[var(--dim)]">No tests yet. Your scores will appear here and persist across reloads.</p>
        : <ul className="mt-3 space-y-2">{data?.attempts.map((a) => (
            <li key={a.id} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-4 py-3 flex justify-between gap-3 flex-wrap text-sm">
              <span>{label(a.kind)} · <b>{a.score}/{a.total} ({Math.round((a.score / a.total) * 100)}%)</b>
                {Math.round((a.score / a.total) * 100) >= 80 && <span className="text-[var(--accent)] font-semibold"> · Gate cleared</span>}
                {a.pending && <span className="text-[var(--gold)]"> · saved on this device, will sync</span>}</span>
              <span className="text-[var(--dim)]">{new Date(a.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
            </li>))}</ul>}

      <h2 className="font-display text-2xl mt-7">Mistake notebook {open.length > 0 && <span className="text-base text-[var(--gold)]">({open.length} to revise)</span>}</h2>
      {mistakes.length === 0
        ? <p className="mt-2 text-sm text-[var(--dim)]">Empty — wrong answers from blank-map, tests and PYQs land here automatically.</p>
        : <ul className="mt-3 space-y-2.5">{mistakes.map((m) => {
            const c = m.cca3 ? byCode.get(m.cca3) : undefined;
            return (
              <li key={m.id} className={`rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 ${m.resolved ? "opacity-55" : ""}`}>
                <p className="text-xs text-[var(--dim)]">{label(m.kind)} · {new Date(m.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}{m.pendingRef ? " · saved on this device, will sync" : ""}</p>
                <p className="mt-1 text-sm whitespace-pre-line leading-relaxed">{m.prompt}</p>
                <p className="mt-1.5 text-sm">You said: <span className="text-[var(--danger)]">{m.userAnswer}</span> · Correct: <b className="text-[var(--accent)]">{m.correctAnswer}</b></p>
                <div className="mt-2.5 flex gap-2 flex-wrap">
                  {c && <button type="button" onClick={() => openCountry(c)} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs">Revise {c.name} on map</button>}
                  <button type="button" onClick={() => {
                    if (m.pendingRef && m.answerIndex !== undefined) onPendingResolved(m.pendingRef, m.answerIndex, !m.resolved);
                    else resolve.mutate({ id: m.id, resolved: !m.resolved });
                  }}
                    className="rounded-full border border-[var(--accent)] text-[var(--accent)] px-3 py-1.5 text-xs font-semibold">
                    {m.resolved ? "Reopen" : "Mark revised"}
                  </button>
                </div>
              </li>
            );
          })}</ul>}

      {actionError && <p className="mt-4 text-sm text-[var(--danger)]" role="alert">{actionError}</p>}
      <div className="mt-8 border-t border-[var(--border)] pt-4">
        {!confirmReset
          ? <button type="button" onClick={() => setConfirmReset(true)} className="text-sm text-[var(--danger)]">Reset all progress…</button>
          : <div className="flex items-center gap-3 flex-wrap" role="alert">
              <p className="text-sm">Delete all mastery, scores, mistakes and answers?</p>
              <button type="button" onClick={() => reset.mutate()} disabled={reset.isPending} className="rounded-full bg-[var(--danger)] text-black font-semibold px-4 py-2 text-sm">Yes, reset</button>
              <button type="button" onClick={() => setConfirmReset(false)} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">Keep my progress</button>
            </div>}
      </div>
    </div>
  );
}

function StagesView({ attempts, go, goTest }: {
  attempts: { kind: string; score: number; total: number }[]; go: (v: View) => void; goTest: (c: string) => void;
}) {
  const bestFor = (kind: string, legacy = false) => attempts
    .filter((a) => a.kind === kind || (legacy && a.kind === "stage-test"))
    .reduce((m, a) => Math.max(m, Math.round((a.score / a.total) * 100)), 0);
  const stages = [
    { n: 1, title: "Foundation + Africa deep", body: `All ${COUNTRIES.length} countries on the map; Africa's ${inContinent("Africa").length} countries deep — one-liners, India angle, physical layers, blank-map practice, stage test, PYQs, saved mastery and mistake notebook.`, best: bestFor("stage-test:Africa", true), action: () => goTest("Africa"), cta: "Africa stage test" },
    { n: 2, title: "Americas + Europe deep", body: "South America, North America and Europe deep with the same structure, layer toggles (rivers/mountains/deserts/climate), blank-map practice, 80%-gate stage tests per continent and expanded PYQs.", best: Math.max(bestFor("stage-test:Europe"), bestFor("stage-test:South America"), bestFor("stage-test:North America")), action: () => go("continents"), cta: "Explore continents" },
    { n: 3, title: "Asia + Oceania deep · Resources atlas · PYQ bank", body: "Every one of the 195 countries is now Deep — no Basic labels remain. India's neighbourhood deep-dive, resources atlas, chokepoints master list, and the PYQ bank filterable by continent, topic and year.", best: Math.max(bestFor("stage-test:Asia"), bestFor("stage-test:Oceania")), action: () => go("pyqs"), cta: "Open PYQ bank" },
    { n: 4, title: "Trade simulation through straits", body: "Animated trade routes by commodity through Hormuz, Malacca, Bab-el-Mandeb, Suez, Panama, Gibraltar, Turkish Straits and more. Chokepoint cards with sourced figures (EIA 2024) or an explicit 'not yet sourced' label, 'what if it closes?' mode with India's exposure, country trade cards and continent trade cycles.", best: 0, action: () => go("trade"), cta: "Open trade simulation" },
    { n: 5, title: "Daily opinion · Why in news · World Final", body: "Daily Mains-style prompt tied to a place on the map (submit, then compare with a model outline; answers saved), why-in-news themes with a last-verified date, spaced revision from your mistake notebook, daily 5-minute test, streaks, compare-two-countries, and the World Final whole-world test.", best: bestFor("world-final"), action: () => goTest("World Final"), cta: "Take the World Final" },
  ];
  return (
    <div>
      <h1 className="font-display text-3xl">The five stages — all live</h1>
      <p className="text-sm text-[var(--dim)] mt-1">Development was divided into five stages. Saare stages ab build ho gaye hain — har country Deep, trade simulation, daily habit aur World Final ke saath.</p>
      <div className="mt-5 space-y-3">
        {stages.map((s) => (
          <article key={s.n} className="rounded-2xl border bg-[var(--surface)] border-[var(--accent)] p-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="font-display text-2xl"><span className="text-[var(--gold)]">Stage {s.n}</span> · {s.title}</h2>
              <span className="rounded-full px-3 py-1 text-xs font-semibold bg-[var(--accent)] text-[var(--on-accent)]">LIVE NOW</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text)]/90">{s.body}</p>
            <div className="mt-3 flex gap-2 flex-wrap items-center">
              <button type="button" onClick={s.action} className="rounded-full bg-[var(--gold)] text-black font-semibold px-4 py-2 text-sm">{s.cta}</button>
              {s.best > 0 && <span className="text-sm text-[var(--dim)]">Your best: {s.best}%{s.best >= 80 ? " — gate cleared" : " — 80% clears the gate"}</span>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function relativeLabel(x: Summit): string {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(`${x.start}T00:00:00`); const end = new Date(`${x.end}T00:00:00`);
  const day = 86400000;
  if (today >= start && today <= end) return "Happening now";
  if (end < today) {
    const d = Math.round((today.getTime() - end.getTime()) / day);
    if (d === 1) return "Ended yesterday";
    if (d < 14) return `Ended ${d} days ago`;
    if (d < 60) return `Ended about ${Math.round(d / 7)} weeks ago`;
    if (d < 365) return `Ended about ${Math.round(d / 30)} months ago`;
    return `Ended about ${(d / 365).toFixed(1)} years ago`;
  }
  const d = Math.round((start.getTime() - today.getTime()) / day);
  if (d === 1) return "Starts tomorrow";
  if (d < 14) return `In ${d} days`;
  if (d < 60) return `In about ${Math.round(d / 7)} weeks`;
  if (d < 365) return `In about ${Math.round(d / 30)} months`;
  return `In about ${(d / 365).toFixed(1)} years`;
}
const isUpcoming = (x: Summit) => new Date(`${x.end}T23:59:59`) >= new Date();

function SummitCard({ x, openCountry, goPhysical, goTrade, onDone, saveResult }: {
  x: Summit; openCountry: (c: Country) => void;
  goPhysical: (preset?: string) => void; goTrade: (preset?: string) => void; onDone: () => void; saveResult?: LinkProps["saveResult"];
}) {
  const host = byCode.get(x.country);
  const links: LinkProps = { openCountry, goPhysical, goTrade, onDone, saveResult };
  const orgPyqs = PYQS.filter((q) => (q.orgs ?? []).includes(x.org));
  return (
    <article className="rounded-2xl bg-[var(--surface)] border border-[var(--gold)] p-4 sm:p-5" aria-label={x.name}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs font-semibold text-[var(--gold)] tracking-wide">{x.org.toUpperCase()} · {x.topic.toUpperCase()}</p>
          <h2 className="font-display text-2xl leading-tight mt-1">◆ {x.name}</h2>
          <p className="text-sm text-[var(--dim)] mt-1">{x.city}{host ? `, ${host.name}` : ""} · {x.dateLabel}</p>
        </div>
        <div className="text-right space-y-1">
          <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${isUpcoming(x) ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface2)] text-[var(--dim)]"}`}>{relativeLabel(x)}</span>
          {!x.confirmed && <span className="block rounded-full px-2.5 py-1 text-xs font-semibold border border-[var(--danger)] text-[var(--danger)]">Tentative / unconfirmed</span>}
        </div>
      </div>
      <dl className="mt-4 space-y-3 text-sm leading-relaxed">
        <div><dt className="text-[var(--dim)] text-xs">Key participants</dt><dd>{x.participants}</dd></div>
        <div><dt className="text-[var(--dim)] text-xs">Main topic / agenda</dt><dd>{x.agenda}</dd></div>
        <div><dt className="text-[var(--dim)] text-xs">{isUpcoming(x) ? "Status" : "Major outcomes / decisions"}</dt><dd>{x.outcomes}</dd></div>
        <div className="rounded-xl bg-[var(--surface2)] p-3.5">
          <dt className="text-xs font-semibold text-[var(--accent)] tracking-wide">WHY IT MATTERS FOR INDIA / UPSC</dt>
          <dd className="mt-1">{x.india}</dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap gap-2 items-center">
        {host && <button type="button" onClick={() => openCountry(host)} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs hover:border-[var(--accent)]">{host.flag} Open {host.name} on the map</button>}
        <a href={x.sourceUrl} target="_blank" rel="noreferrer" className="text-xs text-[var(--accent)] underline">Source: {x.sourceLabel} · dataset verified {SUMMITS_VERIFIED}</a>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {host && <button type="button" className={chip(false)} onClick={() => goTrade(host.cca3)}>🚢 Trade &amp; deals of {host.name}</button>}
        {host && <button type="button" className={chip(false)} onClick={() => goPhysical(`continent:${host.continent}`)}>〰️ {host.continent} rivers · mountains · deserts</button>}
        {FEATURES.filter((f) => f.countries.includes(x.country)).slice(0, 4).map((f) => (
          <button key={f.id} type="button" className={chip(false)} onClick={() => goPhysical(f.id)}>
            {KIND_META.find((k) => k.id === f.kind)?.icon} {f.name}
          </button>
        ))}
      </div>
      <PyqSection title={`PYQs asked on ${x.org}`} pyqs={orgPyqs} links={links}
        emptyLabel={`No verified PYQ in the bank yet for ${x.org}.`} />
    </article>
  );
}

function SummitsView({ preset, openCountry, goPhysical, goTrade, onDone, saveResult }: {
  preset: string | null; openCountry: (c: Country) => void;
  goPhysical: (preset?: string) => void; goTrade: (preset?: string) => void; onDone: () => void; saveResult: LinkProps["saveResult"];
}) {
  const presetOrg = preset?.startsWith("org:") ? preset.slice(4) : null;
  const [when, setWhen] = useState<"all" | "upcoming" | "recent">("all");
  const [org, setOrg] = useState(presetOrg ?? "All");
  const [topic, setTopic] = useState("All");
  const [region, setRegion] = useState("All");
  const [selectedId, setSelectedId] = useState<string | null>(
    preset && !presetOrg ? preset : (SUMMITS.find((x) => x.org === presetOrg)?.id ?? "g20-2026"));
  const orgs = ["All", ...Array.from(new Set(SUMMITS.map((x) => x.org)))];
  const topics = ["All", ...Array.from(new Set(SUMMITS.map((x) => x.topic)))];
  const regions = ["All", ...Array.from(new Set(SUMMITS.map((x) => x.region)))];
  const list = SUMMITS.filter((x) =>
    (when === "all" || (when === "upcoming" ? isUpcoming(x) : !isUpcoming(x))) &&
    (org === "All" || x.org === org) && (topic === "All" || x.topic === topic) && (region === "All" || x.region === region))
    .sort((a, b) => when === "recent" ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start));
  const upcoming = list.filter(isUpcoming); const recent = list.filter((x) => !isUpcoming(x)).sort((a, b) => b.start.localeCompare(a.start));
  const selected = SUMMITS.find((x) => x.id === selectedId) ?? list[0] ?? null;
  const pins = list.map((x) => ({ label: x.name, lat: x.lat, lng: x.lng, id: x.id, kind: "summit" as const }));
  const selIdx = selected ? pins.findIndex((p) => p.id === selected.id) : -1;
  const selectSummit = (id: string) => { setSelectedId(id); setTimeout(() => document.getElementById("summit-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };

  // Hypothetical what-if summit (clearly labelled, visually distinct)
  const [hypo, setHypo] = useState<string[]>(["CHN", "RUS", "USA"]);
  const [hypoTopic, setHypoTopic] = useState("Nuclear risk & arms control");
  const [hypoRun, setHypoRun] = useState(false);
  const hypoNames = hypo.map((c) => byCode.get(c)?.name ?? c);

  const row = (x: Summit) => (
    <button key={x.id} type="button" onClick={() => selectSummit(x.id)} aria-pressed={selected?.id === x.id}
      className={`w-full text-left rounded-xl border p-3.5 ${selected?.id === x.id ? "border-[var(--gold)] bg-[var(--surface2)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
      <span className="flex justify-between gap-2 flex-wrap">
        <span className="font-display text-lg">◆ {x.name}</span>
        <span className={`text-xs font-semibold ${isUpcoming(x) ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>{relativeLabel(x)}</span>
      </span>
      <span className="block text-sm text-[var(--dim)] mt-0.5">{x.city}, {byCode.get(x.country)?.name ?? x.country} · {x.dateLabel}{x.confirmed ? "" : " · tentative"}</span>
      <span className="block text-[13px] mt-1 leading-snug">{x.agenda}</span>
      {PYQS.some((q) => (q.orgs ?? []).includes(x.org)) && (
        <span className="mt-1.5 inline-block rounded-full bg-[var(--gold)] px-2 py-0.5 text-xs font-bold text-[#231a04]">
          🎯 {PYQS.filter((q) => (q.orgs ?? []).includes(x.org)).length} verified {x.org} PYQ{PYQS.filter((q) => (q.orgs ?? []).includes(x.org)).length > 1 ? "s" : ""} inside
        </span>)}
    </button>
  );

  return (
    <div>
      <h1 className="font-display text-3xl">Summits &amp; conferences — duniya kahan mil rahi hai</h1>
      <p className="text-sm text-[var(--dim)] mt-1 leading-relaxed">
        Major real summits on the map: kahan hua, kab hua, kaun baitha, kya decide hua — aur India/UPSC ke liye kyun important hai.
        Dataset last verified <b className="text-[var(--text)]">{SUMMITS_VERIFIED}</b>. Future dates that are not officially confirmed are labelled
        <b className="text-[var(--danger)]"> tentative</b>. Tap a gold ◆ pin or any timeline card.
      </p>
      <div className="mt-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3.5 text-sm leading-relaxed">
        <b className="text-[var(--gold)]">Tumhara example, sach mein hua tha — bas Beijing mein nahi, Shenzhen mein.</b>{" "}
        Trump, Xi aur Putin 19 Nov 2026 ko APEC ke sidelines par mile aur “nuclear war cannot be won and must never be fought” par
        four-point Declaration toward Peace diya.{" "}
        <button type="button" onClick={() => { setWhen("all"); setOrg("All"); setTopic("All"); setRegion("All"); selectSummit("shenzhen-trilateral-2026"); }}
          className="text-[var(--accent)] underline font-semibold">Woh summit kholo →</button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by time">
        {([["all", "All summits"], ["upcoming", "Upcoming"], ["recent", "Recently held"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={when === id} onClick={() => setWhen(id)} className={chip(when === id)}>{label}</button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {([["Organisation", org, setOrg, orgs], ["Topic", topic, setTopic, topics], ["Region", region, setRegion, regions]] as const).map(([label, val, set, opts]) => (
          <div key={label}>
            <label htmlFor={`summit-${label}`} className="text-xs text-[var(--dim)]">{label}</label>
            <select id={`summit-${label}`} value={val} onChange={(e) => set(e.target.value)}
              className="ml-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] px-2.5 py-1.5 text-sm max-w-[180px]">
              {opts.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        ))}
        <p className="text-xs text-[var(--dim)] self-center" role="status">Showing {list.length} of {SUMMITS.length} summits</p>
      </div>

      <div className="mt-3 rounded-2xl overflow-hidden border border-[var(--border)] p-2 pb-1 bg-[#0a1f33]">
        <AtlasMap center={{ lat: selected?.lat ?? 20, lng: selected?.lng ?? 20 }} zoom={selected ? 3 : 2}
          pins={pins} selectedIndex={selIdx >= 0 ? selIdx : null}
          highlightCode={selected?.country ?? null}
          onSelectPin={(i) => { const pin = pins[i]; if (pin) selectSummit(pin.id); }}
          ariaLabel="World map with gold diamond pins for major summits"
          className="h-[46vh] min-h-[320px] w-full rounded-xl" />
      </div>

      <div className="mt-4" id="summit-detail">{selected ? <SummitCard x={selected} openCountry={openCountry} goPhysical={goPhysical} goTrade={goTrade} onDone={onDone} saveResult={saveResult} />
        : <p className="text-[var(--dim)]">No summit matches these filters. Clear a filter to see more.</p>}</div>

      {when !== "recent" && upcoming.length > 0 && (
        <><h2 className="font-display text-2xl mt-8">Upcoming conferences</h2>
        <div className="mt-3 grid sm:grid-cols-2 gap-2.5">{upcoming.map(row)}</div></>
      )}
      {when !== "upcoming" && recent.length > 0 && (
        <><h2 className="font-display text-2xl mt-8">Recently held</h2>
        <p className="text-sm text-[var(--dim)] mt-1">Newest first — “one week ago / one month ago” labels are computed from the actual end date.</p>
        <div className="mt-3 grid sm:grid-cols-2 gap-2.5">{recent.map(row)}</div></>
      )}
      {list.length === 0 && <p className="mt-6 text-[var(--dim)]">No summit matches these filters yet.</p>}

      <section className="mt-10 rounded-2xl border-2 border-dashed border-[#c084fc] bg-[#1b1030] p-5" aria-label="Hypothetical what-if summit simulator">
        <p className="text-xs font-bold tracking-widest text-[#c084fc]">⚠ HYPOTHETICAL — SCENARIO ANALYSIS, NOT A REAL EVENT</p>
        <h2 className="font-display text-2xl mt-2">What-if summit simulator</h2>
        <p className="text-sm text-[var(--dim)] mt-1 leading-relaxed">
          Apni table banao: teen countries chuno, ek topic chuno, aur dekho ki aisi baithak mein kya discuss hoga.
          Ye koi asli conference nahi hai — upar wale gold ◆ summits hi real hain.
        </p>
        <div className="mt-3 grid sm:grid-cols-3 gap-2.5">
          {hypo.map((code, i) => (
            <div key={i}>
              <label htmlFor={`hypo-${i}`} className="text-xs text-[var(--dim)]">Seat {i + 1}</label>
              <select id={`hypo-${i}`} value={code} onChange={(e) => { const n = [...hypo]; n[i] = e.target.value; setHypo(n); setHypoRun(false); }}
                className="mt-1 w-full rounded-xl bg-[var(--surface)] border border-[#c084fc] px-3 py-2.5">
                {COUNTRIES.map((c) => <option key={c.cca3} value={c.cca3}>{c.name}</option>)}
              </select>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 items-end">
          <div>
            <label htmlFor="hypo-topic" className="text-xs text-[var(--dim)]">Topic</label>
            <select id="hypo-topic" value={hypoTopic} onChange={(e) => { setHypoTopic(e.target.value); setHypoRun(false); }}
              className="ml-2 rounded-lg bg-[var(--surface)] border border-[#c084fc] px-2.5 py-2 text-sm">
              {["Nuclear risk & arms control", "Trade war & tariffs", "Climate finance", "Energy & chokepoints", "AI governance", "UN Security Council reform"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <button type="button" onClick={() => setHypoRun(true)} className="rounded-full bg-[#c084fc] text-black font-semibold px-5 py-2.5 text-sm">Simulate this summit (hypothetical)</button>
        </div>
        {hypoRun && (
          <div className="mt-4 rounded-xl bg-[var(--surface)] border border-[#c084fc] p-4 text-sm leading-relaxed" role="status">
            <p className="font-display text-lg">Hypothetical table: {hypoNames.join(" · ")} — {hypoTopic}</p>
            <p className="text-xs text-[#c084fc] font-semibold mt-0.5">Scenario analysis only. This meeting has not happened; no decisions below are real.</p>
            <ul className="mt-3 space-y-2 list-disc pl-5">
              {hypo.map((code) => { const c = byCode.get(code); return c ? (
                <li key={code}><b>{c.flag} {c.name}</b> brings to the table: {DEEP[code]?.fact} <span className="text-[var(--dim)]">India angle: {DEEP[code]?.india}</span></li>
              ) : null; })}
              <li><b>Agenda questions a real summit would have to answer:</b> What is each side's red line on {hypoTopic.toLowerCase()}? What can be verified, not just promised? Who is not at the table but affected — including India?</li>
              <li><b>UPSC use:</b> turn this into a Mains outline — context, each side's interest, India's stake, way forward. Compare it with the real Shenzhen trilateral above to see how thin real declarations can be.</li>
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
