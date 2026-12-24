import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { MapViewer } from "@hatch/space-sdk/map";
import { api } from "./api";
import { COUNTRIES, type Country } from "./data/countries";
import { AFRICA_DEEP, AFRICA_PHYSICAL } from "./data/africa-deep";
import { PYQS } from "./data/pyqs";

const AFRICA = COUNTRIES.filter((c) => c.continent === "Africa");
const CONTINENTS = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"];
const byCode = new Map(COUNTRIES.map((c) => [c.cca3, c]));
const byName = new Map(COUNTRIES.map((c) => [c.name, c]));
type View = "map" | "africa" | "countries" | "practice" | "test" | "pyqs" | "progress" | "stages";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i] as T; a[i] = a[j] as T; a[j] = t;
  }
  return a;
}
const pick = <T,>(arr: T[], n: number) => shuffle(arr).slice(0, n);

// ---- boundary geometry (Meta published countries GeoJSON) ----
type Geo = { type: string; features: { properties: Record<string, unknown>; geometry: unknown }[] };
let geoCache: Geo | null = null;
function useBoundaries() {
  const [geo, setGeo] = useState<Geo | null>(geoCache);
  useEffect(() => {
    if (geoCache) return;
    fetch("https://external.xx.fbcdn.net/maps/static/boundaries/v2/countries.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((g: Geo) => {
        for (const f of g.features) {
          const code = String(f.properties.iso_3 ?? "");
          f.properties.value = byCode.get(code)?.continent === "Africa" ? 2 : byCode.has(code) ? 1 : null;
          f.properties.coverage = byCode.get(code)?.continent === "Africa" ? "Deep · Stage 1" : "Basic";
        }
        geoCache = g; setGeo(g);
      })
      .catch(() => setGeo(null));
  }, []);
  return geo;
}
function overlaysFor(geo: Geo | null, selected: string | null) {
  if (!geo) return [];
  const layers: unknown[] = [{
    id: "countries", data: geo,
    layers: [
      { id: "countries-fill", type: "fill", source: "countries",
        filter: ["!=", ["get", "value"], null],
        paint: { "fill-color": ["interpolate", ["linear"], ["get", "value"], 1, "#1b3a5c", 2, "#0f766e"], "fill-opacity": 0.55 } },
      { id: "countries-outline", type: "line", source: "countries",
        paint: { "line-color": "#d4a94e", "line-width": 0.6, "line-opacity": 0.5 } },
    ],
  }];
  if (selected) {
    const feat = geo.features.filter((f) => f.properties.iso_3 === selected);
    if (feat.length) layers.push({
      id: "selected", data: { type: "FeatureCollection", features: feat },
      layers: [{ id: "selected-fill", type: "fill", source: "selected",
        paint: { "fill-color": "#d4a94e", "fill-opacity": 0.65 } }],
    });
  }
  return layers;
}

export function App() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>("map");
  const [selected, setSelected] = useState<Country | null>(null);
  const [mapFocus, setMapFocus] = useState<{ lat: number; lng: number; zoom: number }>({ lat: 14, lng: 18, zoom: 2 });
  const progress = useQuery({ queryKey: ["progress"], queryFn: () => api.getProgress({}) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["progress"] });
  const markSeen = useMutation({ mutationFn: (cca3: string) => api.markSeen({ cca3 }), onSuccess: invalidate, onError: () => {} });
  const mastery = useMemo(() => new Map((progress.data?.mastery ?? []).map((m) => [m.cca3, m])), [progress.data]);

  const openCountry = (c: Country, fly = true) => {
    setSelected(c);
    if (fly) setMapFocus({ lat: c.lat, lng: c.lng, zoom: c.continent === "Africa" ? 4 : 3 });
    if (c.continent === "Africa" && !mastery.has(c.cca3)) markSeen.mutate(c.cca3);
  };

  const nav: { id: View; label: string }[] = [
    { id: "map", label: "Map" }, { id: "africa", label: "Africa" },
    { id: "countries", label: `Countries (${COUNTRIES.length})` },
    { id: "practice", label: "Blank map" }, { id: "test", label: "Stage test" },
    { id: "pyqs", label: "PYQs" }, { id: "progress", label: "Progress" }, { id: "stages", label: "Stages" },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <header className="px-4 pt-3 pb-2 max-w-6xl mx-auto w-full">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <p className="font-display text-lg text-[var(--gold)]">Stage 1 · Africa deep</p>
          <p className="text-xs text-[var(--dim)]">{COUNTRIES.length} countries · {AFRICA.length} deep · {COUNTRIES.length - AFRICA.length} basic</p>
        </div>
        <nav aria-label="Sections" className="mt-2 flex flex-wrap gap-1.5 pb-1">
          {nav.map((n) => (
            <button key={n.id} type="button" onClick={() => setView(n.id)} aria-pressed={view === n.id}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm border ${view === n.id ? "bg-[var(--accent)] text-[var(--on-accent)] border-transparent font-semibold" : "border-[var(--border)] text-[var(--dim)]"}`}>
              {n.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="px-4 pb-10 max-w-6xl mx-auto w-full">
        {view === "map" && <MapHome selected={selected} openCountry={openCountry} focus={mapFocus} setFocus={setMapFocus} mastery={mastery} go={setView} />}
        {view === "africa" && <AfricaView openCountry={(c) => { openCountry(c); setView("map"); }} mastery={mastery} attempts={progress.data?.attempts ?? []} />}
        {view === "countries" && <CountriesView openCountry={(c) => { openCountry(c); setView("map"); }} mastery={mastery} />}
        {view === "practice" && <PracticeView onDone={invalidate} />}
        {view === "test" && <TestView onDone={invalidate} />}
        {view === "pyqs" && <PyqView onDone={invalidate} openCountry={(c) => { openCountry(c); setView("map"); }} />}
        {view === "progress" && <ProgressView data={progress.data} loading={progress.isPending} onDone={invalidate} openCountry={(c) => { openCountry(c); setView("map"); }} />}
        {view === "stages" && <StagesView attempts={progress.data?.attempts ?? []} go={setView} />}
        <footer className="mt-10 border-t border-[var(--border)] pt-3 text-xs text-[var(--dim)] leading-relaxed">
          Data sources: country basics (capital, currency, language, neighbours) from the mledoze/countries dataset (ODbL), snapshot verified 24 Dec 2026 · map boundaries: Meta published country geometry · Africa notes written for UPSC revision, qualitative facts only · PYQs cross-checked against published UPSC Prelims papers and keys. Boundaries are shown as published by the map provider.
        </footer>
      </main>
    </div>
  );
}

type MasteryMap = Map<string, { cca3: string; state: string; correct: number; wrong: number }>;
function masteryBadge(state: string | undefined) {
  if (state === "mastered") return <span className="text-[11px] font-semibold text-[var(--accent)]">● Mastered</span>;
  if (state === "tested") return <span className="text-[11px] font-semibold text-[var(--gold)]">● Tested</span>;
  if (state === "seen") return <span className="text-[11px] text-[var(--dim)]">● Seen</span>;
  return <span className="text-[11px] text-[var(--dim)]">○ Unseen</span>;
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
                <span className="text-xs text-[var(--dim)]">{c.capital.join(", ")} · {c.continent === "Africa" ? "Deep" : "Basic"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CountryCard({ c, openCountry, mastery }: { c: Country; openCountry: (c: Country) => void; mastery: MasteryMap }) {
  const deep = AFRICA_DEEP[c.cca3];
  return (
    <article className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 sm:p-5" aria-label={`${c.name} card`}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-3xl leading-tight">{c.flag} {c.name}</h2>
          <p className="text-sm text-[var(--dim)]">{c.region} · {c.continent}{c.landlocked ? " · Landlocked" : ""}</p>
        </div>
        <div className="text-right">
          <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${deep ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border border-[var(--gold)] text-[var(--gold)]"}`}>
            {deep ? "Deep · Stage 1" : "Basic card"}
          </span>
          {deep && <div className="mt-1">{masteryBadge(mastery.get(c.cca3)?.state)}</div>}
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
      {deep ? (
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
      ) : (
        <p className="mt-4 text-sm text-[var(--dim)]">Deep UPSC layer (one-liner, India angle, PYQs) for {c.continent} arrives in a later stage. This basic card is live now so no country is missing.</p>
      )}
    </article>
  );
}

function MapHome({ selected, openCountry, focus, setFocus, mastery, go }: {
  selected: Country | null; openCountry: (c: Country, fly?: boolean) => void;
  focus: { lat: number; lng: number; zoom: number }; setFocus: (f: { lat: number; lng: number; zoom: number }) => void;
  mastery: MasteryMap; go: (v: View) => void;
}) {
  const geo = useBoundaries();
  const [failed, setFailed] = useState(false);
  const pins = useMemo(() => {
    const list = AFRICA.map((c) => ({ label: c.name, lat: c.lat, lng: c.lng, cca3: c.cca3 }));
    if (selected && selected.continent !== "Africa") list.push({ label: selected.name, lat: selected.lat, lng: selected.lng, cca3: selected.cca3 });
    return list;
  }, [selected]);
  const selectedIndex = selected ? pins.findIndex((p) => p.cca3 === selected.cca3) : null;
  return (
    <div>
      <h1 className="font-display text-3xl sm:text-4xl leading-tight">Map ko level-by-level <span className="text-[var(--gold)]">jeeto.</span></h1>
      <p className="mt-1 text-sm text-[var(--dim)]">Africa is lit up — Stage 1. Tap a teal dot, or search any of the {COUNTRIES.length} countries.</p>
      <div className="mt-3"><SearchBox openCountry={openCountry} /></div>
      <div className="mt-3 flex gap-2">
        <button type="button" className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm" onClick={() => setFocus({ lat: 14, lng: 18, zoom: 2 })}>World view</button>
        <button type="button" className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm" onClick={() => setFocus({ lat: 6, lng: 20, zoom: 3 })}>Zoom to Africa</button>
        <span className="ml-auto hidden sm:flex items-center gap-3 text-xs text-[var(--dim)]">
          <span><span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#0f766e] mr-1" />Deep (Africa)</span>
          <span><span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#1b3a5c] mr-1" />Basic</span>
        </span>
      </div>
      {failed ? (
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="font-semibold">Map unavailable on this device.</p>
          <p className="text-sm text-[var(--dim)] mt-1">Every country is still here — pick from the list:</p>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-80 overflow-y-auto">
            {AFRICA.map((c) => <button key={c.cca3} type="button" onClick={() => openCountry(c)} className="text-left rounded-lg border border-[var(--border)] px-2.5 py-2 text-sm">{c.flag} {c.name}</button>)}
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-2xl overflow-hidden border border-[var(--border)]">
          <MapViewer baseStyle="dark" center={{ lat: focus.lat, lng: focus.lng }} zoom={focus.zoom}
            places={pins} overlays={overlaysFor(geo, selected?.cca3 ?? null)}
            selectedIndex={selectedIndex !== null && selectedIndex >= 0 ? selectedIndex : null}
            marker={(_p, _i, sel) => `<div class="atlas-pin${sel ? " atlas-pin--selected" : ""}"></div>`}
            tooltip={(f) => { const p = (f as { properties?: Record<string, unknown> }).properties ?? {}; return `${String(p.name ?? "")} · ${String(p.coverage ?? "")}`; }}
            onSelectPlace={(i) => { if (i !== null) { const pin = pins[i]; const c = pin ? byCode.get(pin.cca3) : undefined; if (c) openCountry(c, false); } }}
            onUnavailable={() => setFailed(true)}
            className="h-[52vh] min-h-[340px] w-full" />
        </div>
      )}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px] items-start">
        <div>
          {selected
            ? <CountryCard c={selected} openCountry={openCountry} mastery={mastery} />
            : <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5">
                <h2 className="font-display text-2xl">Start with Africa</h2>
                <p className="mt-1 text-sm text-[var(--dim)] leading-relaxed">54 countries, each with a UPSC one-liner and India angle. Learn a few, then test yourself on the blank map. Score 80% in the stage test to clear the Stage 2 gate.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => go("africa")} className="rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-semibold px-4 py-2 text-sm">Explore Africa</button>
                  <button type="button" onClick={() => go("practice")} className="rounded-full border border-[var(--gold)] text-[var(--gold)] px-4 py-2 text-sm">Blank-map practice</button>
                </div>
              </div>}
        </div>
        <aside className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4">
          <h2 className="font-display text-xl">Africa at a glance</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-[var(--dim)]">
            <li><b className="text-[var(--text)]">{AFRICA.length}</b> countries · largest: Algeria · most populous: Nigeria</li>
            <li>Longest river: Nile · Highest peak: Kilimanjaro (Tanzania)</li>
            <li>Largest hot desert: Sahara · Largest lake: Victoria</li>
            <li>Island nations: Madagascar, Mauritius, Seychelles, Comoros, Cabo Verde, São Tomé &amp; Príncipe</li>
          </ul>
          <button type="button" onClick={() => go("test")} className="mt-3 w-full rounded-xl bg-[var(--gold)] text-black font-semibold py-2.5 text-sm">Take the Africa stage test</button>
        </aside>
      </div>
    </div>
  );
}

function AfricaView({ openCountry, mastery, attempts }: {
  openCountry: (c: Country) => void; mastery: MasteryMap;
  attempts: { kind: string; score: number; total: number }[];
}) {
  const mastered = AFRICA.filter((c) => mastery.get(c.cca3)?.state === "mastered").length;
  const tested = AFRICA.filter((c) => ["tested", "mastered"].includes(mastery.get(c.cca3)?.state ?? "")).length;
  const seen = AFRICA.filter((c) => mastery.has(c.cca3)).length;
  const best = attempts.filter((a) => a.kind === "stage-test").reduce((m, a) => Math.max(m, Math.round((a.score / a.total) * 100)), 0);
  const [region, setRegion] = useState("All");
  const regions = ["All", ...Array.from(new Set(AFRICA.map((c) => c.region)))];
  const list = region === "All" ? AFRICA : AFRICA.filter((c) => c.region === region);
  return (
    <div>
      <h1 className="font-display text-3xl">Africa — Stage 1 deep</h1>
      <p className="text-sm text-[var(--dim)] mt-1">All {AFRICA.length} countries with UPSC one-liner + India angle. Mastery fills by testing, not by reading.</p>
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[["Seen", `${seen}/${AFRICA.length}`], ["Tested", `${tested}/${AFRICA.length}`], ["Mastered", `${mastered}/${AFRICA.length}`], ["Best stage test", best ? `${best}%` : "—"]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3">
            <p className="text-xs text-[var(--dim)]">{k}</p><p className="font-display text-2xl mt-0.5">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 h-2.5 rounded-full bg-[var(--surface2)] overflow-hidden" role="progressbar" aria-valuenow={mastered} aria-valuemax={AFRICA.length} aria-label="Africa mastery">
        <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${(mastered / AFRICA.length) * 100}%` }} />
      </div>
      <div className="mt-5 flex flex-wrap gap-1.5 pb-1" role="group" aria-label="Filter by region">
        {regions.map((r) => (
          <button key={r} type="button" aria-pressed={region === r} onClick={() => setRegion(r)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm border ${region === r ? "bg-[var(--gold)] text-black border-transparent font-semibold" : "border-[var(--border)] text-[var(--dim)]"}`}>{r}</button>
        ))}
      </div>
      <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {list.map((c) => (
          <button key={c.cca3} type="button" onClick={() => openCountry(c)}
            className="text-left rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3.5 hover:border-[var(--accent)]">
            <span className="flex justify-between gap-2"><span className="font-display text-lg">{c.flag} {c.name}</span>{masteryBadge(mastery.get(c.cca3)?.state)}</span>
            <span className="block text-sm text-[var(--dim)] mt-0.5">Capital: {c.capital.join(" · ")} · {c.region}</span>
            <span className="block text-[13px] mt-1.5 leading-snug text-[var(--text)]/85 line-clamp-2">{AFRICA_DEEP[c.cca3]?.fact}</span>
          </button>
        ))}
      </div>
      <h2 className="font-display text-2xl mt-8">Physical Africa — the layers UPSC asks from</h2>
      <div className="mt-3 space-y-2.5">
        {AFRICA_PHYSICAL.map((s, i) => (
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
    </div>
  );
}

function CountriesView({ openCountry, mastery }: { openCountry: (c: Country) => void; mastery: MasteryMap }) {
  const [continent, setContinent] = useState("All");
  const [q, setQ] = useState("");
  const list = COUNTRIES.filter((c) =>
    (continent === "All" || c.continent === continent) &&
    (q.trim() === "" || c.name.toLowerCase().includes(q.toLowerCase()) || c.capital.join(" ").toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      <h1 className="font-display text-3xl">Every country — {COUNTRIES.length} of them</h1>
      <p className="text-sm text-[var(--dim)] mt-1">193 UN members + Vatican City + Palestine. Africa is Deep in Stage 1; every other country has a live Basic card until its stage arrives.</p>
      <div className="mt-4 flex flex-wrap gap-1.5 pb-1" role="group" aria-label="Filter by continent">
        {["All", ...CONTINENTS].map((ct) => {
          const n = ct === "All" ? COUNTRIES.length : COUNTRIES.filter((c) => c.continent === ct).length;
          return <button key={ct} type="button" aria-pressed={continent === ct} onClick={() => setContinent(ct)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm border ${continent === ct ? "bg-[var(--accent)] text-[var(--on-accent)] border-transparent font-semibold" : "border-[var(--border)] text-[var(--dim)]"}`}>{ct} · {n}</button>;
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
                  <span className={`text-[11px] font-semibold ${c.continent === "Africa" ? "text-[var(--accent)]" : "text-[var(--gold)]"}`}>{c.continent === "Africa" ? "DEEP" : "BASIC"}</span>
                </span>
                <span className="block text-sm text-[var(--dim)] mt-0.5">{c.capital.join(" · ")} · {c.continent}</span>
                {c.continent === "Africa" && <span className="block mt-1">{masteryBadge(mastery.get(c.cca3)?.state)}</span>}
              </button>
            ))}
          </div>}
    </div>
  );
}

interface AnswerRecord { cca3: string | null; correct: boolean; prompt: string; correctAnswer: string; userAnswer: string }

function PracticeView({ onDone }: { onDone: () => void }) {
  const geo = useBoundaries();
  const [mode, setMode] = useState<"click" | "name">("click");
  const [round, setRound] = useState<Country[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [options, setOptions] = useState<Country[]>([]);
  const [failed, setFailed] = useState(false);
  const startedAt = useRef(0);
  const target = round?.[idx] ?? null;
  const done = round !== null && idx >= round.length;
  const score = records.filter((r) => r.correct).length;

  const record = useMutation({
    mutationFn: async (args: { answers: AnswerRecord[]; score: number; total: number; durationSec: number }) => {
      await api.recordAnswers({ kind: "blank-map", answers: args.answers });
      return api.saveAttempt({ kind: "blank-map", score: args.score, total: args.total, durationSec: args.durationSec });
    },
    onSuccess: onDone, onError: () => {},
  });

  const start = (m: "click" | "name") => {
    const r = pick(AFRICA, 10);
    setMode(m); setRound(r); setIdx(0); setRecords([]); setFeedback(null); setFailed(false);
    startedAt.current = Date.now();
    const t = r[0]; if (t) setOptions(shuffle([t, ...pick(AFRICA.filter((c) => c.cca3 !== t.cca3), 3)]));
  };
  const answer = (chosen: Country) => {
    if (!target || feedback) return;
    const correct = chosen.cca3 === target.cca3;
    const rec: AnswerRecord = {
      cca3: target.cca3, correct,
      prompt: mode === "click" ? `Blank map: tap ${target.name}` : "Blank map: name the highlighted country",
      correctAnswer: target.name, userAnswer: chosen.name,
    };
    const next = [...records, rec];
    setRecords(next);
    setFeedback(correct ? `Correct — ${target.name}, capital ${target.capital.join(" · ")}.` : `That was ${chosen.name}. The answer is ${target.name} (capital ${target.capital.join(" · ")}). Saved to your mistake notebook.`);
    if (idx + 1 >= (round?.length ?? 0)) {
      record.mutate({ answers: next, score: next.filter((r) => r.correct).length, total: next.length, durationSec: Math.round((Date.now() - startedAt.current) / 1000) });
    }
  };
  const nextQ = () => {
    const n = idx + 1; setIdx(n); setFeedback(null);
    const t = round?.[n]; if (t) setOptions(shuffle([t, ...pick(AFRICA.filter((c) => c.cca3 !== t.cca3), 3)]));
  };
  const pins = AFRICA.map((c) => ({ label: " ", lat: c.lat, lng: c.lng, cca3: c.cca3 }));

  return (
    <div>
      <h1 className="font-display text-3xl">Blank-map practice — Africa</h1>
      <p className="text-sm text-[var(--dim)] mt-1">No labels. Ten countries a round. Wrong answers go to your mistake notebook and count toward mastery.</p>
      {!round && (
        <div className="mt-5 grid sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => start("click")} className="text-left rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 hover:border-[var(--accent)]">
            <span className="font-display text-xl">Tap the country</span>
            <span className="block text-sm text-[var(--dim)] mt-1">We name a country, you tap its dot on the blank map.</span>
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
          {failed
            ? <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="font-semibold">Map unavailable — answer from the list instead.</p>
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-72 overflow-y-auto">
                  {AFRICA.map((c) => <button key={c.cca3} type="button" onClick={() => answer(c)} className="text-left rounded-lg border border-[var(--border)] px-2.5 py-2 text-sm">{c.name}</button>)}
                </div>
              </div>
            : <div className="mt-3 rounded-2xl overflow-hidden border border-[var(--border)]">
                <MapViewer baseStyle="dark" center={{ lat: 6, lng: 20 }} zoom={3}
                  places={pins} overlays={overlaysFor(geo, mode === "name" || feedback ? target.cca3 : null)}
                  marker={(_p, i) => `<div class="atlas-pin${mode === "name" && pins[i]?.cca3 === target.cca3 ? " atlas-pin--target" : ""}"></div>`}
                  tooltip={() => "?"}
                  onSelectPlace={(i) => { if (mode === "click" && i !== null) { const c = byCode.get(pins[i]?.cca3 ?? ""); if (c) answer(c); } }}
                  onUnavailable={() => setFailed(true)}
                  className="h-[50vh] min-h-[330px] w-full" />
              </div>}
          {mode === "name" && !failed && (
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
          <p className="text-[var(--dim)] mt-1">{score >= 8 ? "Sharp. The stage test is within reach." : score >= 5 ? "Getting there — check your mistake notebook and go again." : "Africa is big. Revise the map, then retry."}</p>
          <p className="text-xs text-[var(--dim)] mt-2">{record.isPending ? "Saving your round…" : "Round saved to your progress."}</p>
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
function buildTest(): TestQ[] {
  const qs: TestQ[] = [];
  for (const c of pick(AFRICA, 5)) {
    const cap = c.capital[0] ?? "";
    const opts = shuffle([cap, ...pick(AFRICA.filter((x) => x.cca3 !== c.cca3), 3).map((x) => x.capital[0] ?? "")]);
    qs.push({ kind: "Capital", cca3: c.cca3, prompt: `What is the capital of ${c.name}?`, options: opts, answer: opts.indexOf(cap), explain: `${c.name} — capital ${c.capital.join(" · ")}.` });
  }
  for (const c of pick(AFRICA, 3)) {
    const opts = shuffle([c, ...pick(AFRICA.filter((x) => x.cca3 !== c.cca3), 3)]);
    qs.push({ kind: "Map identification", cca3: c.cca3, prompt: "Which country is highlighted in gold on the map?", options: opts.map((x) => x.name), answer: opts.findIndex((x) => x.cca3 === c.cca3), explain: `That is ${c.name} (${c.region}), capital ${c.capital.join(" · ")}.`, mapCountry: c });
  }
  for (const c of pick(AFRICA, 3)) {
    const fact = AFRICA_DEEP[c.cca3]?.fact ?? "";
    const opts = shuffle([c, ...pick(AFRICA.filter((x) => x.cca3 !== c.cca3), 3)]);
    qs.push({ kind: "UPSC fact", cca3: c.cca3, prompt: `Which country does this describe?\n“${fact}”`, options: opts.map((x) => x.name), answer: opts.findIndex((x) => x.cca3 === c.cca3), explain: `That describes ${c.name}.` });
  }
  for (const c of pick(AFRICA.filter((x) => x.neighbours.length >= 2), 2)) {
    const neighbour = c.neighbours[Math.floor(Math.random() * c.neighbours.length)] ?? "";
    const others = pick(AFRICA.filter((x) => x.name !== neighbour && !c.neighbours.includes(x.name) && x.cca3 !== c.cca3), 3).map((x) => x.name);
    const opts = shuffle([neighbour, ...others]);
    qs.push({ kind: "Neighbours", cca3: c.cca3, prompt: `Which of these countries shares a land border with ${c.name}?`, options: opts, answer: opts.indexOf(neighbour), explain: `${c.name} borders ${c.neighbours.join(", ")}.` });
  }
  for (const c of pick(AFRICA, 2)) {
    const cur = c.currencies[0] ?? "";
    const opts = shuffle([cur, ...pick(AFRICA.filter((x) => x.cca3 !== c.cca3 && x.currencies[0] !== cur), 3).map((x) => x.currencies[0] ?? "")]);
    qs.push({ kind: "Currency", cca3: c.cca3, prompt: `What is the currency of ${c.name}?`, options: opts, answer: opts.indexOf(cur), explain: `${c.name} uses ${c.currencies.join("; ")}.` });
  }
  return shuffle(qs);
}

function TestView({ onDone }: { onDone: () => void }) {
  const geo = useBoundaries();
  const [qs, setQs] = useState<TestQ[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [result, setResult] = useState<{ score: number; percent: number } | null>(null);
  const startedAt = useRef(0);
  const submitted = useRef(false);

  const submit = (answers: number[]) => {
    if (!qs || submitted.current) return;
    submitted.current = true;
    const records: AnswerRecord[] = qs.map((q, i) => ({
      cca3: q.cca3, correct: answers[i] === q.answer, prompt: q.prompt,
      correctAnswer: q.options[q.answer] ?? "", userAnswer: answers[i] !== undefined && answers[i] >= 0 ? (q.options[answers[i]] ?? "") : "Not answered",
    }));
    const score = records.filter((r) => r.correct).length;
    setResult({ score, percent: Math.round((score / qs.length) * 100) });
    void (async () => {
      try {
        await api.recordAnswers({ kind: "stage-test", answers: records });
        await api.saveAttempt({ kind: "stage-test", score, total: qs.length, durationSec: Math.round((Date.now() - startedAt.current) / 1000) });
        onDone();
      } catch { /* result still shown; progress refresh will reconcile */ }
    })();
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

  const start = () => {
    setQs(buildTest()); setIdx(0); setChosen([]); setSecondsLeft(600); setResult(null);
    submitted.current = false; startedAt.current = Date.now();
  };
  const q = qs?.[idx];
  const mm = String(Math.floor(secondsLeft / 60)); const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div>
      <h1 className="font-display text-3xl">Africa stage test</h1>
      <p className="text-sm text-[var(--dim)] mt-1">15 questions — capitals, map identification, UPSC facts, neighbours, currencies. 10 minutes. <b className="text-[var(--gold)]">80% clears the Stage 2 gate.</b></p>
      {!qs && (
        <button type="button" onClick={start} className="mt-5 rounded-full bg-[var(--gold)] text-black font-semibold px-6 py-3">Start the test</button>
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
          {q.mapCountry && (
            <div className="mt-3 rounded-2xl overflow-hidden border border-[var(--border)]">
              <MapViewer baseStyle="dark" center={{ lat: 6, lng: 20 }} zoom={3}
                places={[{ label: " ", lat: q.mapCountry.lat, lng: q.mapCountry.lng }]}
                overlays={overlaysFor(geo, q.mapCountry.cca3)}
                marker={() => `<div class="atlas-pin atlas-pin--target"></div>`}
                tooltip={() => "?"}
                onUnavailable={() => {}}
                className="h-[38vh] min-h-[260px] w-full" />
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
              ? <p className="mt-3 font-semibold text-[var(--accent)]">Stage 2 gate cleared. Americas + Europe deep unlocks when Stage 2 ships — your score is saved.</p>
              : <p className="mt-3 font-semibold text-[var(--gold)]">Below the 80% gate. Your wrong answers are in the mistake notebook — revise those countries and retake.</p>}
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

function PyqView({ onDone, openCountry }: { onDone: () => void; openCountry: (c: Country) => void }) {
  const [picked, setPicked] = useState<Record<string, number>>({});
  const answer = (id: string, i: number) => {
    if (picked[id] !== undefined) return;
    setPicked({ ...picked, [id]: i });
    const q = PYQS.find((x) => x.id === id);
    if (!q) return;
    void api.recordAnswers({
      kind: "pyq",
      answers: [{ cca3: q.tags[0] ?? null, correct: i === q.answer, prompt: `UPSC ${q.year}: ${q.question}`, correctAnswer: q.options[q.answer] ?? "", userAnswer: q.options[i] ?? "" }],
    }).then(onDone).catch(() => {});
  };
  const attempted = Object.keys(picked).length;
  const correct = PYQS.filter((q) => picked[q.id] === q.answer).length;
  return (
    <div>
      <h1 className="font-display text-3xl">Africa PYQs — starter set</h1>
      <p className="text-sm text-[var(--dim)] mt-1">{PYQS.length} real UPSC Prelims questions touching Africa, each cross-checked against published papers/keys. Attempt first, explanation after. The full PYQ bank arrives in Stage 3.</p>
      {attempted > 0 && <p className="mt-2 text-sm" role="status">Attempted {attempted} · Correct {correct}</p>}
      <div className="mt-4 space-y-3">
        {PYQS.map((q) => {
          const p = picked[q.id];
          return (
            <article key={q.id} className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 sm:p-5">
              <p className="text-xs font-semibold text-[var(--gold)]">UPSC PRELIMS {q.year} · {q.topic.toUpperCase()}</p>
              <p className="mt-2 whitespace-pre-line leading-relaxed">{q.question}</p>
              <div className="mt-3 grid sm:grid-cols-2 gap-2">
                {q.options.map((opt, i) => {
                  const state = p === undefined ? "" : i === q.answer ? "border-[var(--accent)] bg-[var(--surface2)] font-semibold" : i === p ? "border-[var(--danger)]" : "opacity-60";
                  return <button key={opt} type="button" disabled={p !== undefined} onClick={() => answer(q.id, i)}
                    className={`rounded-xl border border-[var(--border)] px-4 py-2.5 text-left ${state}`}>{"ABCD"[i]}. {opt}</button>;
                })}
              </div>
              {p !== undefined && (
                <div className="mt-3 text-sm leading-relaxed" role="status">
                  <p><b className={p === q.answer ? "text-[var(--accent)]" : "text-[var(--danger)]"}>{p === q.answer ? "Correct." : `Wrong — answer is ${"ABCD"[q.answer]}. ${q.options[q.answer]}.`}</b></p>
                  <p className="mt-1 text-[var(--text)]/90">{q.explanation}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {q.tags.map((t) => { const c = byCode.get(t); return c ? (
                      <button key={t} type="button" onClick={() => openCountry(c)} className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs hover:border-[var(--accent)]">{c.flag} {c.name} on map</button>
                    ) : null; })}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

type ProgressData = {
  mastery: { cca3: string; state: string; correct: number; wrong: number }[];
  attempts: { id: number; kind: string; score: number; total: number; durationSec: number; createdAt: string }[];
  mistakes: { id: number; kind: string; cca3: string | null; prompt: string; correctAnswer: string; userAnswer: string; resolved: boolean; createdAt: string }[];
} | undefined;

function ProgressView({ data, loading, onDone, openCountry }: {
  data: ProgressData; loading: boolean; onDone: () => void; openCountry: (c: Country) => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const resolve = useMutation({ mutationFn: (a: { id: number; resolved: boolean }) => api.resolveMistake(a), onSuccess: onDone, onError: () => {} });
  const reset = useMutation({ mutationFn: () => api.resetProgress({}), onSuccess: () => { setConfirmReset(false); onDone(); }, onError: () => {} });
  if (loading) return <p className="text-[var(--dim)]">Loading your progress…</p>;
  const mastery = new Map((data?.mastery ?? []).map((m) => [m.cca3, m]));
  const counts = { mastered: 0, tested: 0, seen: 0 };
  for (const m of mastery.values()) { if (m.state in counts) counts[m.state as keyof typeof counts]++; }
  const mistakes = data?.mistakes ?? [];
  const open = mistakes.filter((m) => !m.resolved);
  return (
    <div>
      <h1 className="font-display text-3xl">Your progress</h1>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {[["Mastered", counts.mastered], ["Tested", counts.tested], ["Seen", counts.seen]].map(([k, v]) => (
          <div key={k as string} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3 text-center">
            <p className="font-display text-3xl">{v as number}</p><p className="text-xs text-[var(--dim)]">{k as string} of {AFRICA.length} African countries</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-[var(--dim)]">Mastered = at least 3 correct answers with 75%+ accuracy for that country.</p>

      <h2 className="font-display text-2xl mt-7">Test history</h2>
      {(data?.attempts.length ?? 0) === 0
        ? <p className="mt-2 text-sm text-[var(--dim)]">No tests yet. Your stage-test and blank-map scores will appear here and persist across reloads.</p>
        : <ul className="mt-3 space-y-2">{data?.attempts.map((a) => (
            <li key={a.id} className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-4 py-3 flex justify-between gap-3 flex-wrap text-sm">
              <span>{a.kind === "stage-test" ? "Africa stage test" : "Blank-map round"} · <b>{a.score}/{a.total} ({Math.round((a.score / a.total) * 100)}%)</b>
                {a.kind === "stage-test" && Math.round((a.score / a.total) * 100) >= 80 && <span className="text-[var(--accent)] font-semibold"> · Gate cleared</span>}</span>
              <span className="text-[var(--dim)]">{new Date(a.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
            </li>))}</ul>}

      <h2 className="font-display text-2xl mt-7">Mistake notebook {open.length > 0 && <span className="text-base text-[var(--gold)]">({open.length} to revise)</span>}</h2>
      {mistakes.length === 0
        ? <p className="mt-2 text-sm text-[var(--dim)]">Empty — wrong answers from blank-map, stage test and PYQs land here automatically.</p>
        : <ul className="mt-3 space-y-2.5">{mistakes.map((m) => {
            const c = m.cca3 ? byCode.get(m.cca3) : undefined;
            return (
              <li key={m.id} className={`rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 ${m.resolved ? "opacity-55" : ""}`}>
                <p className="text-xs text-[var(--dim)]">{m.kind} · {new Date(m.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                <p className="mt-1 text-sm whitespace-pre-line leading-relaxed">{m.prompt}</p>
                <p className="mt-1.5 text-sm">You said: <span className="text-[var(--danger)]">{m.userAnswer}</span> · Correct: <b className="text-[var(--accent)]">{m.correctAnswer}</b></p>
                <div className="mt-2.5 flex gap-2 flex-wrap">
                  {c && <button type="button" onClick={() => openCountry(c)} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs">Revise {c.name} on map</button>}
                  <button type="button" onClick={() => resolve.mutate({ id: m.id, resolved: !m.resolved })}
                    className="rounded-full border border-[var(--accent)] text-[var(--accent)] px-3 py-1.5 text-xs font-semibold">
                    {m.resolved ? "Reopen" : "Mark revised"}
                  </button>
                </div>
              </li>
            );
          })}</ul>}

      <div className="mt-8 border-t border-[var(--border)] pt-4">
        {!confirmReset
          ? <button type="button" onClick={() => setConfirmReset(true)} className="text-sm text-[var(--danger)]">Reset all progress…</button>
          : <div className="flex items-center gap-3 flex-wrap" role="alert">
              <p className="text-sm">Delete all mastery, scores and mistakes?</p>
              <button type="button" onClick={() => reset.mutate()} disabled={reset.isPending} className="rounded-full bg-[var(--danger)] text-black font-semibold px-4 py-2 text-sm">Yes, reset</button>
              <button type="button" onClick={() => setConfirmReset(false)} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">Keep my progress</button>
            </div>}
      </div>
    </div>
  );
}

function StagesView({ attempts, go }: { attempts: { kind: string; score: number; total: number }[]; go: (v: View) => void }) {
  const best = attempts.filter((a) => a.kind === "stage-test").reduce((m, a) => Math.max(m, Math.round((a.score / a.total) * 100)), 0);
  const stages = [
    { n: 1, title: "Foundation + Africa deep", status: "live" as const, body: `All ${COUNTRIES.length} countries on the map with basic cards; Africa's ${AFRICA.length} countries deep — one-liners, India angle, physical layers, blank-map practice, stage test, starter PYQs, saved mastery and mistake notebook.` },
    { n: 2, title: "Americas + Europe deep", status: "locked" as const, body: "South America, North America and Europe get the same deep treatment, with their own stage tests and PYQs. Gate: 80% in the Africa stage test." },
    { n: 3, title: "Asia + Oceania deep · Resources atlas · Full PYQ bank", status: "locked" as const, body: "Every country deep, including India's neighbourhood and Pacific island nations. Resources atlas (lithium, rare earths, oil, uranium), chokepoints master list, and the complete PYQ bank filterable by topic, year and continent." },
    { n: 4, title: "Trade simulation through straits", status: "locked" as const, body: "Animated trade flows by commodity and country through Hormuz, Malacca, Bab-el-Mandeb, Suez, Panama and Gibraltar — with sourced numbers (source + year on screen) and a 'what if it closes?' mode showing India's exposure." },
    { n: 5, title: "Daily opinion · Why in news · World Final", status: "locked" as const, body: "Daily Mains-style opinion prompt tied to the map, a why-in-news layer, spaced-repetition revision with a 5-minute daily test, and the World Final: a mixed whole-world mastery test." },
  ];
  return (
    <div>
      <h1 className="font-display text-3xl">The five stages</h1>
      <p className="text-sm text-[var(--dim)] mt-1">Development is divided into five stages. Stage 1 is live; the rest unlock as they are built — nothing here is pretend-playable.</p>
      <div className="mt-5 space-y-3">
        {stages.map((s) => (
          <article key={s.n} className={`rounded-2xl border p-5 ${s.status === "live" ? "bg-[var(--surface)] border-[var(--accent)]" : "bg-[var(--surface)]/60 border-[var(--border)] opacity-80"}`}>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="font-display text-2xl"><span className="text-[var(--gold)]">Stage {s.n}</span> · {s.title}</h2>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.status === "live" ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                {s.status === "live" ? "LIVE NOW" : "LOCKED · COMING"}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text)]/90">{s.body}</p>
            {s.n === 1 && (
              <div className="mt-3 flex gap-2 flex-wrap items-center">
                <button type="button" onClick={() => go("test")} className="rounded-full bg-[var(--gold)] text-black font-semibold px-4 py-2 text-sm">Africa stage test</button>
                <span className="text-sm text-[var(--dim)]">{best ? `Your best: ${best}%${best >= 80 ? " — Stage 2 gate cleared" : " — 80% clears the gate"}` : "No attempt yet — 80% clears the Stage 2 gate."}</span>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
