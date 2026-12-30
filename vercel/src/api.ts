// Fetch client for the Vercel Serverless Functions in /api.
// Same method names/signatures the Muse actions client exposed, so
// App.tsx needed no changes beyond imports.
//
// Identity: an anonymous per-browser UUID kept in localStorage and sent as
// the `x-user-id` header. Each aspirant's progress/opinions/mistakes are
// stored server-side under that id — no signup. Clearing browser storage
// (or switching device) starts a fresh profile; real accounts can replace
// this later without changing the API shape.

const USER_ID_KEY = "geopolitics-analysis-user-id";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function userId(): string {
  try {
    const existing = window.localStorage.getItem(USER_ID_KEY);
    if (existing && UUID_RE.test(existing)) return existing;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === "x" ? r : (r & 0x3) | 0x8;
            return v.toString(16);
          });
    window.localStorage.setItem(USER_ID_KEY, id);
    return id;
  } catch {
    // Storage blocked (private mode etc.): fall back to a session-only id so
    // the site still works; progress just won't survive a reload.
    return "00000000-0000-4000-8000-000000000000";
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-user-id": userId(),
      ...(init?.headers ?? {}),
    },
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

const post = <T>(path: string, body: unknown): Promise<T> =>
  call<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });

export interface ProgressResponse {
  mastery: { cca3: string; state: "seen" | "tested" | "mastered"; correct: number; wrong: number }[];
  attempts: { id: number; kind: string; score: number; total: number; durationSec: number; clientRef: string | null; createdAt: string }[];
  mistakes: {
    id: number; kind: string; cca3: string | null; prompt: string;
    correctAnswer: string; userAnswer: string; resolved: boolean; createdAt: string;
  }[];
  opinions: {
    id: number; promptId: string; cca3: string | null; prompt: string;
    body: string; wordCount: number; createdAt: string;
  }[];
}

export interface AnswerRecord {
  cca3: string | null;
  correct: boolean;
  prompt: string;
  correctAnswer: string;
  userAnswer: string;
}

export const api = {
  getProgress: (_args: Record<string, never>): Promise<ProgressResponse> =>
    call<ProgressResponse>("/api/progress", { method: "GET" }),

  markSeen: (args: { cca3: string }): Promise<{ ok: boolean }> =>
    post("/api/mark-seen", args),

  recordAnswers: (args: {
    kind: "blank-map" | "stage-test" | "pyq" | "world-final" | "daily-test" | "revision";
    answers: AnswerRecord[];
  }): Promise<{ recorded: number; mistakesSaved: number }> =>
    post("/api/record-answers", args),

  saveAttempt: (args: {
    kind: string; score: number; total: number; durationSec: number;
  }): Promise<{ id: number; percent: number }> =>
    post("/api/save-attempt", args),

  saveTestResult: (args: {
    clientRef: string;
    kind: "blank-map" | "stage-test" | "pyq" | "world-final" | "daily-test" | "revision";
    attemptKind: string | null; score: number; total: number; durationSec: number;
    answers: AnswerRecord[];
  }): Promise<{ attemptId: number | null; mistakesSaved: number; duplicate: boolean }> =>
    post("/api/save-test-result", args),

  saveOpinion: (args: {
    promptId: string; cca3: string | null; prompt: string; body: string;
  }): Promise<{ id: number; wordCount: number }> =>
    post("/api/save-opinion", args),

  resolveMistake: (args: { id: number; resolved: boolean }): Promise<{ ok: boolean }> =>
    post("/api/resolve-mistake", args),

  resetProgress: (_args: Record<string, never>): Promise<{ ok: boolean }> =>
    post("/api/reset-progress", {}),
};
