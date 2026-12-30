import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { WORLD_FEATURES } from "./data/world-geometry";

// Self-contained world map. The previous Meta MapViewer loaded tiles,
// style and boundary geometry from external.xx.fbcdn.net at runtime; on
// the user's device that host never answered, so every map was a silent
// blank box. This renderer draws the bundled boundary geometry
// (data/world-geometry.ts) as SVG — no external requests, works offline,
// and can never blank out. Coordinates are Web-Mercator degrees:
// x = longitude, y = -merc(latitude).

export interface AtlasPin {
  label: string;
  lat: number;
  lng: number;
  kind?: "country" | "chokepoint" | "summit" | "endpoint";
}

// Physical-geography features drawn on the bundled map: glowing river
// courses with flow dots (source -> mouth), relief-style mountain markers,
// and colour-coded lake/desert/grassland regions. All geometry is bundled
// in data/features.ts — zero external requests, like the country shapes.
export interface AtlasFeature {
  id: string;
  label: string;
  kind: "river" | "lake" | "mountain" | "desert" | "grassland" | "greenland";
  lat: number;
  lng: number;
  path?: [number, number][];
  rx?: number;
  ry?: number;
}
const FEATURE_STYLE: Record<AtlasFeature["kind"], { fill: string; stroke: string }> = {
  river: { fill: "none", stroke: "#38bdf8" },
  lake: { fill: "rgba(56,189,248,0.5)", stroke: "#7dd3fc" },
  mountain: { fill: "#b45309", stroke: "#f59e0b" },
  desert: { fill: "rgba(212,169,78,0.30)", stroke: "#d4a94e" },
  grassland: { fill: "rgba(74,222,128,0.24)", stroke: "#4ade80" },
  greenland: { fill: "rgba(224,242,254,0.55)", stroke: "#e0f2fe" },
};

const merc = (lat: number) => {
  const clamped = Math.max(-62, Math.min(84, lat));
  return (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (clamped * Math.PI) / 360));
};
const proj = (lat: number, lng: number) => ({ x: lng, y: -merc(lat) });

const Y_TOP = -150; // above the northernmost bundled geometry
const Y_BOTTOM = 80; // below Antarctica's clamped edge
const spanForZoom = (zoom: number) => Math.min(360, 720 / 2 ** zoom);

function clampView(cx: number, cy: number, span: number, vbH: number) {
  const x = span >= 360 ? 0 : Math.max(-180 + span / 2, Math.min(180 - span / 2, cx));
  const y = vbH >= Y_BOTTOM - Y_TOP
    ? (Y_TOP + Y_BOTTOM) / 2
    : Math.max(Y_TOP + vbH / 2, Math.min(Y_BOTTOM - vbH / 2, cy));
  return { cx: x, cy: y };
}

// Animated ships sailing the route polyline. Own component + rAF so the
// animation re-renders only these three dots, never the whole map.
function RouteShips({ segments, span }: { segments: [number, number][][]; span: number }) {
  const legs = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    const cum: number[] = [];
    let total = 0;
    for (const seg of segments) {
      seg.forEach(([lng, lat], i) => {
        const p = proj(lat, lng);
        if (i > 0) {
          const prev = pts[pts.length - 1] as { x: number; y: number };
          total += Math.hypot(p.x - prev.x, p.y - prev.y);
        }
        pts.push(p);
        cum.push(total);
      });
    }
    return { pts, cum, total };
  }, [segments]);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const started = performance.now();
    const tick = (now: number) => {
      setProgress(((now - started) / 18000) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (legs.total === 0 || legs.pts.length === 0) return null;
  const at = (f: number) => {
    const d = f * legs.total;
    let i = legs.cum.findIndex((c) => c >= d);
    if (i < 0) i = legs.cum.length - 1;
    const p = legs.pts[i] as { x: number; y: number };
    if (i === 0) return p;
    const prev = legs.pts[i - 1] as { x: number; y: number };
    const segLen = (legs.cum[i] as number) - (legs.cum[i - 1] as number);
    const t = segLen > 0 ? (d - (legs.cum[i - 1] as number)) / segLen : 0;
    return { x: prev.x + (p.x - prev.x) * t, y: prev.y + (p.y - prev.y) * t };
  };
  const r = span / 105;
  return (
    <g aria-hidden="true">
      {[0, 1 / 3, 2 / 3].map((offset) => {
        const p = at((progress + offset) % 1);
        return (
          <g key={offset}>
            <circle cx={p.x} cy={p.y} r={r * 1.9} fill="rgba(212,169,78,0.25)" />
            <circle cx={p.x} cy={p.y} r={r} fill="#f5c451" stroke="#07182b" strokeWidth={span / 700} />
          </g>
        );
      })}
    </g>
  );
}

export function AtlasMap({
  center, zoom, pins = [], selectedIndex = null, onSelectPin, onSelectCountry,
  highlightCode = null, routeSegments, showLabels = false, className = "", ariaLabel,
  features = [], selectedFeatureId = null, onSelectFeature,
}: {
  center: { lat: number; lng: number };
  zoom: number;
  pins?: AtlasPin[];
  selectedIndex?: number | null;
  onSelectPin?: (index: number) => void;
  onSelectCountry?: (code: string) => void;
  highlightCode?: string | null;
  routeSegments?: [number, number][][];
  showLabels?: boolean;
  className?: string;
  ariaLabel: string;
  features?: AtlasFeature[];
  selectedFeatureId?: string | null;
  onSelectFeature?: (id: string) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 720, h: 420 });
  const [view, setView] = useState(() => {
    const c = proj(center.lat, center.lng);
    return { cx: c.x, cy: c.y, span: spanForZoom(zoom) };
  });
  const propKey = useRef(`${center.lat},${center.lng},${zoom}`);
  const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const [reducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  // Follow the parent when it asks for a new focus (continent chip, route
  // change, summit selection); local pan/zoom survives unrelated renders.
  // The camera glides to the new focus so switching continents feels like
  // travelling; the glide runs ~650ms and then stops (no per-frame redraw
  // at rest). River flow dots animate via SMIL on their own layer.
  useEffect(() => {
    const key = `${center.lat},${center.lng},${zoom}`;
    if (key === propKey.current) return;
    propKey.current = key;
    const c = proj(center.lat, center.lng);
    const target = { cx: c.x, cy: c.y, span: spanForZoom(zoom) };
    if (reducedMotion) { setView(target); return; }
    let raf = 0;
    const started = performance.now();
    setView((from) => {
      const tick = (now: number) => {
        const t = Math.min(1, (now - started) / 650);
        const e = 1 - (1 - t) ** 3;
        setView({
          cx: from.cx + (target.cx - from.cx) * e,
          cy: from.cy + (target.cy - from.cy) * e,
          span: from.span + (target.span - from.span) * e,
        });
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return from;
    });
    return () => cancelAnimationFrame(raf);
  }, [center.lat, center.lng, zoom, reducedMotion]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const aspect = size.w / size.h;
  const vbH = Math.min(view.span / aspect, 215);
  const { cx, cy } = clampView(view.cx, view.cy, view.span, vbH);
  const viewBox = `${cx - view.span / 2} ${cy - vbH / 2} ${view.span} ${vbH}`;
  const scale = Math.min(size.w / view.span, size.h / vbH); // px per degree
  const pinR = view.span / 150;
  const strokeW = view.span / 650;

  // Tap handling. Do NOT setPointerCapture on pointerdown: capture
  // retargets the following click to the <svg> root, so the country-path
  // and pin onClick handlers never fire for a real touch/mouse tap (the
  // "tapping a country does nothing" bug — synthetic probe clicks hid it).
  // Capture only once the gesture is clearly a drag. On a clean tap with
  // pins present, resolve the NEAREST pin within ~32px here, so small
  // countries are tappable and overlapping pin hit-circles cannot steal
  // the tap for a neighbour; the trailing click is then suppressed. If no
  // pin is near, the click falls through to the country shape / feature.
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, cx, cy, moved: false };
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) > 8) {
      d.moved = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* already released */ }
    }
    if (d.moved) setView((v) => ({ ...v, cx: d.cx - dx / scale, cy: d.cy - dy / scale }));
  };
  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) {
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 350);
      return;
    }
    if (!onSelectPin || pins.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    // preserveAspectRatio="xMidYMid meet": drawn map is letterboxed.
    const drawnScale = Math.min(rect.width / view.span, rect.height / vbH);
    const offsetX = (rect.width - view.span * drawnScale) / 2;
    const offsetY = (rect.height - vbH * drawnScale) / 2;
    const geoX = cx - view.span / 2 + (e.clientX - rect.left - offsetX) / drawnScale;
    const geoY = cy - vbH / 2 + (e.clientY - rect.top - offsetY) / drawnScale;
    let best = -1;
    let bestPx = 32;
    pins.forEach((pin, i) => {
      const p = proj(pin.lat, pin.lng);
      const distPx = Math.hypot((p.x - geoX) * drawnScale, (p.y - geoY) * drawnScale);
      if (distPx < bestPx) { bestPx = distPx; best = i; }
    });
    if (best >= 0) {
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 350);
      onSelectPin(best);
    }
  };
  const zoomBy = (factor: number) =>
    setView((v) => ({ ...v, span: Math.max(14, Math.min(360, v.span * factor)) }));

  const graticule = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let lng = -150; lng <= 180; lng += 30) lines.push({ x1: lng, y1: Y_TOP, x2: lng, y2: Y_BOTTOM });
    for (let lat = -60; lat <= 75; lat += 15) lines.push({ x1: -180, y1: -merc(lat), x2: 180, y2: -merc(lat) });
    return lines;
  }, []);

  return (
    <div>
      <div ref={boxRef} className={`relative overflow-hidden bg-[#0a1f33] ${className}`}>
        <svg
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          className="block h-full w-full cursor-grab active:cursor-grabbing"
          style={{ touchAction: "pan-y" }}
          role="img"
          aria-label={ariaLabel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <rect x={cx - view.span / 2 - 10} y={cy - vbH / 2 - 10} width={view.span + 20} height={vbH + 20} fill="#0a1f33" />
          {graticule.map((l, i) => (
            <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#1d3d5c" strokeWidth={strokeW * 0.7} opacity={0.55} />
          ))}
          {WORLD_FEATURES.map((f) => {
            const highlighted = highlightCode !== null && f.code === highlightCode;
            return (
              <path
                key={`${f.code}-${f.name}`}
                d={f.d}
                fill={highlighted ? "#d4a94e" : "#155e52"}
                fillOpacity={highlighted ? 0.9 : 0.78}
                stroke="#d4a94e"
                strokeOpacity={highlighted ? 0.95 : 0.32}
                strokeWidth={strokeW}
                strokeLinejoin="round"
                style={onSelectCountry && f.code ? { cursor: "pointer" } : undefined}
                onClick={() => {
                  if (onSelectCountry && f.code && !suppressClick.current) onSelectCountry(f.code);
                }}
              >
                <title>{f.name}</title>
              </path>
            );
          })}
          <defs>
            <pattern id="atlas-desert-dots" width={view.span / 55} height={view.span / 55} patternUnits="userSpaceOnUse">
              <circle cx={view.span / 110} cy={view.span / 110} r={view.span / 320} fill="rgba(212,169,78,0.55)" />
            </pattern>
            <pattern id="atlas-grass-hatch" width={view.span / 60} height={view.span / 60} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2={view.span / 60} stroke="rgba(74,222,128,0.4)" strokeWidth={view.span / 500} />
            </pattern>
          </defs>
          {features.length > 0 && (
            <g key={features.map((f) => f.id).join(",")} className="atlas-feature-layer">
              {features.map((f) => {
                const st = FEATURE_STYLE[f.kind];
                const selected = selectedFeatureId === f.id;
                const anchor = proj(f.lat, f.lng);
                const click = () => { if (onSelectFeature && !suppressClick.current) onSelectFeature(f.id); };
                const cursor = onSelectFeature ? { cursor: "pointer" } : undefined;
                if (f.kind === "river" && f.path) {
                  const pts = f.path.map(([lng, lat]) => { const p = proj(lat, lng); return `${p.x},${p.y}`; }).join(" ");
                  const motionPath = f.path.map(([lng, lat], i) => { const p = proj(lat, lng); return `${i === 0 ? "M" : "L"}${p.x},${p.y}`; }).join(" ");
                  return (
                    <g key={f.id} style={cursor} onClick={click}>
                      <title>{f.label} — tap for card and PYQs</title>
                      <polyline points={pts} fill="none" stroke="transparent" strokeWidth={view.span / 28} strokeLinejoin="round" strokeLinecap="round" />
                      <polyline points={pts} fill="none" stroke="#0ea5e9" strokeOpacity={selected ? 0.45 : 0.22} strokeWidth={view.span / (selected ? 55 : 80)} strokeLinejoin="round" strokeLinecap="round" />
                      <polyline points={pts} fill="none" stroke={selected ? "#bae6fd" : st.stroke} strokeWidth={view.span / (selected ? 150 : 220)} strokeLinejoin="round" strokeLinecap="round" />
                      {!reducedMotion && [0, 0.5].map((off) => (
                        <circle key={off} r={view.span / (selected ? 130 : 190)} fill="#e0f2fe" stroke="#0369a1" strokeWidth={view.span / 900}>
                          <animateMotion dur="7s" begin={`${-off * 7}s`} repeatCount="indefinite" path={motionPath} />
                        </circle>
                      ))}
                      {selected && (
                        <text x={anchor.x} y={anchor.y - view.span / 42} textAnchor="middle" fontSize={view.span / 34}
                          fill="#e0f2fe" stroke="#07182b" strokeWidth={view.span / 200} style={{ paintOrder: "stroke", pointerEvents: "none" }}>
                          {f.label}
                        </text>
                      )}
                    </g>
                  );
                }
                if (f.kind === "mountain") {
                  const line = f.path?.map(([lng, lat]) => { const p = proj(lat, lng); return `${p.x},${p.y}`; }).join(" ");
                  const s = view.span / (selected ? 34 : 46);
                  return (
                    <g key={f.id} style={cursor} onClick={click}>
                      <title>{f.label} — tap for card and PYQs</title>
                      {line && <polyline points={line} fill="none" stroke="#92400e" strokeOpacity={selected ? 0.95 : 0.75}
                        strokeWidth={view.span / 130} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${view.span / 90} ${view.span / 160}`} />}
                      <circle cx={anchor.x} cy={anchor.y} r={s * 1.15} fill="transparent" />
                      <polygon points={`${anchor.x},${anchor.y - s} ${anchor.x + s * 0.85},${anchor.y + s * 0.65} ${anchor.x},${anchor.y + s * 0.65}`}
                        fill={selected ? "#fbbf24" : "#d97706"} stroke="#451a03" strokeWidth={view.span / 700} />
                      <polygon points={`${anchor.x},${anchor.y - s} ${anchor.x - s * 0.85},${anchor.y + s * 0.65} ${anchor.x},${anchor.y + s * 0.65}`}
                        fill={selected ? "#f59e0b" : "#92400e"} stroke="#451a03" strokeWidth={view.span / 700} />
                      <polygon points={`${anchor.x},${anchor.y - s} ${anchor.x + s * 0.3},${anchor.y - s * 0.45} ${anchor.x - s * 0.3},${anchor.y - s * 0.45}`}
                        fill="#f8fafc" opacity={0.95} />
                      {selected && (
                        <text x={anchor.x} y={anchor.y - s - view.span / 60} textAnchor="middle" fontSize={view.span / 34}
                          fill="#fde68a" stroke="#07182b" strokeWidth={view.span / 200} style={{ paintOrder: "stroke", pointerEvents: "none" }}>
                          {f.label}
                        </text>
                      )}
                    </g>
                  );
                }
                const rx = f.rx ?? 2; const ry = f.ry ?? 1.4;
                return (
                  <g key={f.id} style={cursor} onClick={click}>
                    <title>{f.label} — tap for card and PYQs</title>
                    <ellipse cx={anchor.x} cy={anchor.y} rx={rx} ry={ry} fill={st.fill}
                      stroke={st.stroke} strokeOpacity={selected ? 1 : 0.65}
                      strokeWidth={view.span / (selected ? 160 : 320)}
                      strokeDasharray={f.kind === "lake" || f.kind === "greenland" ? undefined : `${view.span / 70} ${view.span / 140}`} />
                    {f.kind === "desert" && <ellipse cx={anchor.x} cy={anchor.y} rx={rx} ry={ry} fill="url(#atlas-desert-dots)" pointerEvents="none" />}
                    {f.kind === "grassland" && <ellipse cx={anchor.x} cy={anchor.y} rx={rx} ry={ry} fill="url(#atlas-grass-hatch)" pointerEvents="none" />}
                    <circle cx={anchor.x} cy={anchor.y} r={view.span / (selected ? 90 : 140)}
                      fill={selected ? "#f5c451" : st.stroke} stroke="#07182b" strokeWidth={view.span / 700} />
                    {selected && (
                      <text x={anchor.x} y={anchor.y - ry - view.span / 70} textAnchor="middle" fontSize={view.span / 34}
                        fill="#e8eef4" stroke="#07182b" strokeWidth={view.span / 200} style={{ paintOrder: "stroke", pointerEvents: "none" }}>
                        {f.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          )}
          {routeSegments?.map((seg, i) => {
            const points = seg.map(([lng, lat]) => { const p = proj(lat, lng); return `${p.x},${p.y}`; }).join(" ");
            return (
              <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="round">
                <polyline points={points} stroke="#07182b" strokeWidth={view.span / 80} opacity={0.55} />
                <polyline points={points} stroke="#d4a94e" strokeWidth={view.span / 150} opacity={0.95} />
              </g>
            );
          })}
          {routeSegments && <RouteShips segments={routeSegments} span={view.span} />}
          {pins.map((pin, i) => {
            const p = proj(pin.lat, pin.lng);
            const selected = selectedIndex === i;
            const r = pinR * (selected ? 1.75 : 1);
            const gold = pin.kind === "chokepoint" || pin.kind === "summit" || selected;
            return (
              <g
                key={`${pin.label}-${i}`}
                style={onSelectPin ? { cursor: "pointer" } : undefined}
                onClick={() => { if (onSelectPin && !suppressClick.current) onSelectPin(i); }}
              >
                <title>{pin.label}</title>
                {onSelectPin && <circle cx={p.x} cy={p.y} r={r * 4} fill="transparent" />}
                {pin.kind === "summit" ? (
                  <polygon
                    points={`${p.x},${p.y - r * 1.5} ${p.x + r * 1.5},${p.y} ${p.x},${p.y + r * 1.5} ${p.x - r * 1.5},${p.y}`}
                    fill={selected ? "#2dd4bf" : "#d4a94e"}
                    stroke="#07182b" strokeWidth={strokeW}
                  />
                ) : (
                  <circle
                    cx={p.x} cy={p.y} r={r}
                    fill={gold ? "#d4a94e" : "rgba(45,212,191,0.9)"}
                    stroke="#07182b" strokeWidth={strokeW}
                  />
                )}
                {showLabels && pin.label.trim() && (
                  <text
                    x={p.x} y={p.y - r * 2.4}
                    textAnchor="middle"
                    fontSize={view.span / 38}
                    fill="#e8eef4"
                    stroke="#07182b" strokeWidth={view.span / 220}
                    style={{ paintOrder: "stroke", pointerEvents: "none" }}
                  >
                    {pin.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <div className="absolute bottom-2 right-2 flex flex-col gap-1.5">
          <button type="button" aria-label="Zoom in map" onClick={() => zoomBy(1 / 1.6)}
            className="h-9 w-9 rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-lg leading-none text-[var(--text)]">+</button>
          <button type="button" aria-label="Zoom out map" onClick={() => zoomBy(1.6)}
            className="h-9 w-9 rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-lg leading-none text-[var(--text)]">−</button>
        </div>
        <p className="pointer-events-none absolute bottom-2 left-2.5 text-[10px] text-[var(--dim)]">Drag to pan</p>
      </div>
      <p className="mt-1 text-[10px] text-[var(--dim)]">
        <a href="https://www.facebook.com/maps/attribution_terms" target="_blank" rel="noopener" className="underline">
          © OpenStreetMap contributors, Map Data Legal Notices
        </a>
      </p>
    </div>
  );
}
