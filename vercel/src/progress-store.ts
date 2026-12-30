// On-device progress safety net + question-rotation memory.
//
// Why this exists: on the shared/public link a guest's server writes can
// be refused, and the old code swallowed that error — tests and mistakes
// silently vanished. Now every finished round is first tried against the
// server (saveTestResult, idempotent on clientRef); if that fails the
// whole submission is kept here in localStorage, shown in Progress /
// mistake notebook as "saved on this device", and retried on next load.
// Nothing is ever claimed saved when it is not.
//
// The asked-log remembers which countries the last attempt of each test
// asked about, so the next attempt prefers different countries.

export interface AnswerRecord {
  cca3: string | null;
  correct: boolean;
  prompt: string;
  correctAnswer: string;
  userAnswer: string;
}

export interface Submission {
  clientRef: string;
  kind: "blank-map" | "stage-test" | "pyq" | "world-final" | "daily-test" | "revision";
  attemptKind: string | null;
  score: number;
  total: number;
  durationSec: number;
  answers: AnswerRecord[];
  createdAt: string;
  resolvedMistakes?: number[]; // indexes into answers[] marked revised locally
}

const PENDING_KEY = "upsc-pending-submissions-v1";
const ASKED_KEY = "upsc-asked-countries-v1";

export function newClientRef(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `ref-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full/blocked: server copy is the fallback */
  }
}

export function loadPending(): Submission[] {
  const list = read<Submission[]>(PENDING_KEY, []);
  return Array.isArray(list) ? list : [];
}
export function addPending(sub: Submission): Submission[] {
  const list = loadPending().filter((s) => s.clientRef !== sub.clientRef);
  list.push(sub);
  write(PENDING_KEY, list.slice(-60));
  return loadPending();
}
export function removePending(clientRef: string): Submission[] {
  const list = loadPending().filter((s) => s.clientRef !== clientRef);
  write(PENDING_KEY, list);
  return list;
}
export function clearPending() {
  write(PENDING_KEY, []);
}
export function setPendingMistakeResolved(clientRef: string, answerIndex: number, resolved: boolean): Submission[] {
  const list = loadPending().map((s) => {
    if (s.clientRef !== clientRef) return s;
    const set = new Set(s.resolvedMistakes ?? []);
    if (resolved) set.add(answerIndex); else set.delete(answerIndex);
    return { ...s, resolvedMistakes: [...set] };
  });
  write(PENDING_KEY, list);
  return list;
}

// --- question rotation -------------------------------------------------
type AskedLog = Record<string, string[][]>; // attemptKind -> recent attempts' cca3 lists

export function recordAsked(attemptKind: string, codes: string[]) {
  const log = read<AskedLog>(ASKED_KEY, {});
  const prev = log[attemptKind] ?? [];
  log[attemptKind] = [[...new Set(codes)], ...prev].slice(0, 4);
  write(ASKED_KEY, log);
}

/** Countries asked in the most recent attempt of this test (avoid first). */
export function lastAsked(attemptKind: string): string[] {
  const log = read<AskedLog>(ASKED_KEY, {});
  return log[attemptKind]?.[0] ?? [];
}
