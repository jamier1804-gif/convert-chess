// Cross-device sync for the progress + stats that otherwise live only in
// localStorage: the arcade stat blobs, Endgame Rush best scores, and login-day
// history. (Name / avatar / rating already sync via /api/profile.)
//
// On login we PULL the server blob, UNION it with whatever is in local storage
// (so a device with pre-existing local progress contributes, not overwrites),
// apply the result, and write it back. Thereafter any change debounce-PUSHes the
// current state. localStorage stays the offline/guest cache; the server is the
// cross-device source of truth.

import { get } from 'svelte/store';
import { browser } from '$app/environment';
import { loginDates } from './progress';
import { hydrateRepairPlan, type RepairPlanState, type RepairSessionRecord } from '$lib/training/repairPlan';
import type { DrillKind } from '$lib/training/drills';

// Arcade stat blobs kept as raw JSON under these localStorage keys.
const STAT_KEYS = [
  'sob-stats', 'mate-rush-stats', 'convert-it-stats',
];
// Endgame Rush bests are stored under `countdown-best-mixed--<time>`.
const COUNTDOWN_PREFIX = 'countdown-best-';

// Per-mode trend history (src/lib/skill/history.ts) — kept as one JSON object
// keyed by game, each value a capped list of {t, v} points. Must match that
// file's cap so a merge can never grow the synced blob unbounded.
const MODE_HISTORY_KEY = 'cc-mode-history';
const MODE_HISTORY_CAP = 60;
const REPAIR_PLAN_KEY = 'cc-repair-plan';

interface HistoryPoint { t: string; v: number; }
type ModeHistory = Record<string, HistoryPoint[]>;

let pulled = false;             // don't push until we've merged the server state in
let pushTimer: ReturnType<typeof setTimeout> | null = null;

function readJson(key: string): unknown {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : null; } catch { return null; }
}

function countdownBests(): Record<string, number> {
  const out: Record<string, number> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(COUNTDOWN_PREFIX)) {
      const v = parseInt(localStorage.getItem(k) ?? '');
      if (!Number.isNaN(v)) out[k] = v;
    }
  }
  return out;
}

interface ProgressBlob {
  loginDates?: string[];
  stats?: Record<string, unknown>;
  countdownBests?: Record<string, number>;
  modeHistory?: ModeHistory;
  repairPlan?: Record<string, unknown> | null;
}

function readModeHistory(): ModeHistory {
  const v = readJson(MODE_HISTORY_KEY);
  return v && typeof v === 'object' ? (v as ModeHistory) : {};
}

// Arrays of {t, v} points need dedupe-by-timestamp + re-cap to the most
// recent N — the generic union merge below (Set-based, no re-cap) can't do
// that correctly for arrays of objects, so this field is merged by hand
// instead of going through mergeProgress().
export function mergeModeHistory(local: ModeHistory, server: ModeHistory): ModeHistory {
  const out: ModeHistory = {};
  const keys = new Set([...Object.keys(local ?? {}), ...Object.keys(server ?? {})]);
  for (const k of keys) {
    const byTimestamp = new Map<string, HistoryPoint>();
    for (const p of local?.[k] ?? []) if (p && typeof p.t === 'string') byTimestamp.set(p.t, p);
    for (const p of server?.[k] ?? []) if (p && typeof p.t === 'string') byTimestamp.set(p.t, p);
    const points = Array.from(byTimestamp.values()).sort((a, b) => a.t.localeCompare(b.t));
    out[k] = points.slice(-MODE_HISTORY_CAP);
  }
  return out;
}

function mergeByKind(
  a: RepairSessionRecord['byKind'],
  b: RepairSessionRecord['byKind'],
): RepairSessionRecord['byKind'] {
  if (!a) return b;
  if (!b) return a;
  const out: NonNullable<RepairSessionRecord['byKind']> = { ...a };
  for (const [kind, bv] of Object.entries(b) as [DrillKind, { attempts: number; correct: number }][]) {
    const av = out[kind];
    out[kind] = !av ? bv : { attempts: Math.max(av.attempts, bv.attempts), correct: Math.max(av.correct, bv.correct) };
  }
  return out;
}

export function mergeRepairPlans(
  local: RepairPlanState | null | undefined,
  server: RepairPlanState | null | undefined,
): RepairPlanState | null {
  if (!local) return server ?? null;
  if (!server) return local;
  if (local.diagnosisAt !== server.diagnosisAt) {
    return local.diagnosisAt > server.diagnosisAt ? local : server;
  }

  const sessions: RepairPlanState['sessions'] = {};
  const keys = new Set([...Object.keys(local.sessions ?? {}), ...Object.keys(server.sessions ?? {})]);
  for (const key of keys) {
    const a = local.sessions?.[key];
    const b = server.sessions?.[key];
    if (!a) { if (b) sessions[key] = b; continue; }
    if (!b) { sessions[key] = a; continue; }
    sessions[key] = {
      attempts: Math.max(a.attempts, b.attempts),
      correct: Math.max(a.correct, b.correct),
      startedAt: a.startedAt < b.startedAt ? a.startedAt : b.startedAt,
      completedAt: !a.completedAt ? b.completedAt
        : !b.completedAt ? a.completedAt
          : a.completedAt > b.completedAt ? a.completedAt : b.completedAt,
      byKind: mergeByKind(a.byKind, b.byKind),
    };
  }
  return { ...server, startedAt: local.startedAt < server.startedAt ? local.startedAt : server.startedAt, sessions };
}

export function buildProgressBlob(): ProgressBlob {
  if (!browser) return {};
  const stats: Record<string, unknown> = {};
  for (const k of STAT_KEYS) { const v = readJson(k); if (v) stats[k] = v; }
  return {
    loginDates:     get(loginDates),
    stats,
    countdownBests: countdownBests(),
    modeHistory:    readModeHistory(),
    repairPlan:     readJson(REPAIR_PLAN_KEY) as Record<string, unknown> | null,
  };
}

// Generic union merge: arrays → de-duped union, numbers → max (cumulative stats &
// bests only grow), objects → merge keys recursively, scalars → prefer server.
// Exported for testing — this is the correctness-critical piece of cross-device sync.
export function mergeProgress(local: any, server: any): any {
  if (server === undefined || server === null) return local;
  if (local === undefined || local === null) return server;
  if (Array.isArray(local) && Array.isArray(server)) return Array.from(new Set([...local, ...server]));
  if (typeof local === 'number' && typeof server === 'number') return Math.max(local, server);
  if (typeof local === 'object' && typeof server === 'object' && !Array.isArray(local) && !Array.isArray(server)) {
    const out: Record<string, any> = { ...local };
    for (const k of Object.keys(server)) out[k] = mergeProgress(local[k], server[k]);
    return out;
  }
  return server;
}

function applyBlob(blob: ProgressBlob): void {
  if (!browser || !blob) return;
  if (Array.isArray(blob.loginDates)) loginDates.set(blob.loginDates);
  if (blob.stats) {
    for (const k of STAT_KEYS) {
      if (blob.stats[k]) { try { localStorage.setItem(k, JSON.stringify(blob.stats[k])); } catch { /* quota */ } }
    }
  }
  if (blob.countdownBests) {
    for (const [k, v] of Object.entries(blob.countdownBests)) {
      if (k.startsWith(COUNTDOWN_PREFIX) && typeof v === 'number') {
        const cur = parseInt(localStorage.getItem(k) ?? '');
        if (Number.isNaN(cur) || v > cur) localStorage.setItem(k, String(v));
      }
    }
  }
  if (blob.modeHistory && typeof blob.modeHistory === 'object') {
    try { localStorage.setItem(MODE_HISTORY_KEY, JSON.stringify(blob.modeHistory)); } catch { /* quota */ }
  }
  if (blob.repairPlan && typeof blob.repairPlan === 'object') {
    hydrateRepairPlan(blob.repairPlan as unknown as RepairPlanState);
  }
}

/** Pull the server blob, union it with local, apply, and write the union back. */
export async function pullProgress(): Promise<void> {
  if (!browser) return;
  try {
    const { authedFetch } = await import('$lib/authedFetch');
    const res = await authedFetch('/api/progress');
    if (res.ok) {
      const body = await res.json();
      const server = body?.data;
      if (server && typeof server === 'object') {
        const local = buildProgressBlob();
        const merged = mergeProgress(local, server) as ProgressBlob;
        // mergeProgress's generic array handling can't correctly merge
        // {t,v} point arrays (no dedupe-by-timestamp, no re-cap) — replace
        // whatever it produced for this field with the dedicated merge.
        merged.modeHistory = mergeModeHistory(local.modeHistory ?? {}, server.modeHistory ?? {});
        const localPlan = local.repairPlan as any;
        const serverPlan = server.repairPlan as any;
        merged.repairPlan = mergeRepairPlans(localPlan, serverPlan) as unknown as Record<string, unknown> | null;
        applyBlob(merged);
      }
    }
  } catch { /* offline / guest → keep local only */ }
  pulled = true;
  pushProgress(); // persist the merged union back to the server
}

/** Debounced write of the current progress to the server. No-op until pulled. */
export function pushProgress(): void {
  if (!browser || !pulled) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(async () => {
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      await authedFetch('/api/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: buildProgressBlob() }),
      });
    } catch { /* offline — localStorage already holds it */ }
  }, 1500);
}
