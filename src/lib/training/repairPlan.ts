// Persistent progress for the personalized Endgame Repair Plan.
//
// A diagnosis is the plan's immutable starting point. Re-analyzing creates a
// fresh plan automatically because every record is keyed by the diagnosis's
// storedAt timestamp. Each session is deliberately short (five graded drills)
// and has a focus that can be honoured by the training stream.

import { browser } from '$app/environment';
import { get, writable } from 'svelte/store';
import type { EndgameCategory } from '$lib/endgame/categories';
import { KIND_LABEL, type DrillKind } from './drills';

const KEY = 'cc-repair-plan';

export const REPAIR_PLAN_SESSIONS = 14;
export const REPAIR_SESSION_DRILLS = 5;

export type RepairFocus = 'baseline' | 'decisions' | 'conversion' | 'defence' | 'mixed';

export interface RepairSessionRecord {
  attempts: number;
  correct: number;
  startedAt: string;
  completedAt: string | null;
  /** Per-drill-kind tally within this session — what session content adapts
   *  on (see `weakestKinds`). Optional so plans synced from before this field
   *  existed still parse; treated as empty when absent. */
  byKind?: Partial<Record<DrillKind, { attempts: number; correct: number }>>;
}

export interface RepairPlanState {
  diagnosisAt: string;
  username: string;
  category: EndgameCategory;
  startedAt: string;
  sessions: Record<string, RepairSessionRecord>;
}

export interface RepairSessionSpec {
  number: number;
  focus: RepairFocus;
  label: string;
  description: string;
  kinds: DrillKind[];
}

const FOCUS_SEQUENCE: RepairFocus[] = [
  'baseline',
  'decisions',
  'conversion',
  'defence',
  'mixed',
  'decisions',
  'conversion',
  'defence',
  'mixed',
  'decisions',
  'conversion',
  'defence',
  'mixed',
  'baseline',
];

const FOCUS_COPY: Record<RepairFocus, Omit<RepairSessionSpec, 'number' | 'focus'>> = {
  baseline: {
    label: 'Measure your starting point',
    description: 'A balanced five-position test establishes where the repair work begins.',
    kinds: ['judge', 'solve', 'convert', 'hold'],
  },
  decisions: {
    label: 'Make the right decision',
    description: 'Judge critical moves and calculate the clean continuation.',
    kinds: ['judge', 'solve'],
  },
  conversion: {
    label: 'Turn the edge into a result',
    description: 'Find the winning line, then finish the job against resistance.',
    kinds: ['solve', 'convert'],
  },
  defence: {
    label: 'Save the half-point',
    description: 'Spot the danger and hold positions that are still objectively drawn.',
    kinds: ['judge', 'hold'],
  },
  mixed: {
    label: 'Transfer test',
    description: 'A mixed test checks whether the lesson holds across different positions.',
    kinds: ['judge', 'solve', 'convert', 'hold'],
  },
};

function load(): RepairPlanState | null {
  if (!browser) return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || typeof value.diagnosisAt !== 'string' || !value.sessions) return null;
    return value as RepairPlanState;
  } catch {
    return null;
  }
}

const store = writable<RepairPlanState | null>(load());
store.subscribe((value) => {
  if (!browser) return;
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage disabled/full: keep the plan usable in memory for this visit.
  }
});

export const repairPlan = { subscribe: store.subscribe };

function scheduleSync() {
  if (!browser) return;
  import('$lib/stores/progressSync')
    .then(({ pushProgress }) => pushProgress())
    .catch(() => { /* local progress is still safe */ });
}

/** Apply a server-synced plan to the live store as well as localStorage. */
export function hydrateRepairPlan(value: RepairPlanState): void {
  if (!value || typeof value.diagnosisAt !== 'string' || !value.sessions) return;
  store.set(value);
}

/** A kind needs at least this many graded attempts (across prior sessions)
 *  before its accuracy says anything — one bad drill isn't a pattern. */
const MIN_KIND_ATTEMPTS = 3;
/** Below this accuracy, a kind counts as a concept the plan should repeat. */
const WEAK_KIND_ACCURACY = 0.7;

/**
 * Which drill kinds the player has actually been missing, aggregated across
 * every session completed before `beforeSession` — worst accuracy first,
 * capped to two so a repeat session stays focused rather than becoming
 * "everything again". [] when there isn't enough data yet, or nothing is
 * actually below threshold.
 */
export function weakestKinds(
  plan: RepairPlanState | null | undefined,
  beforeSession: number,
): DrillKind[] {
  if (!plan) return [];
  const totals: Record<DrillKind, { attempts: number; correct: number }> = {
    judge: { attempts: 0, correct: 0 },
    solve: { attempts: 0, correct: 0 },
    convert: { attempts: 0, correct: 0 },
    hold: { attempts: 0, correct: 0 },
  };
  for (const [key, record] of Object.entries(plan.sessions)) {
    if (Number(key) >= beforeSession) continue;
    for (const [kind, tally] of Object.entries(record.byKind ?? {}) as [
      DrillKind,
      { attempts: number; correct: number },
    ][]) {
      totals[kind].attempts += tally.attempts;
      totals[kind].correct += tally.correct;
    }
  }
  return (Object.keys(totals) as DrillKind[])
    .map((kind) => ({ kind, ...totals[kind], accuracy: totals[kind].attempts ? totals[kind].correct / totals[kind].attempts : 1 }))
    .filter((t) => t.attempts >= MIN_KIND_ATTEMPTS && t.accuracy < WEAK_KIND_ACCURACY)
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
    .slice(0, 2)
    .map((t) => t.kind);
}

/**
 * A session's plan — for 'mixed' ("transfer test") sessions, adapts to
 * whatever drill kinds the player has actually been missing so far, instead
 * of always testing the same fixed four-kind mix. Every other focus stays
 * fixed: it already targets a specific pair of kinds by design.
 */
export function sessionSpec(number: number, plan?: RepairPlanState | null): RepairSessionSpec {
  const safeNumber = Math.max(1, Math.min(REPAIR_PLAN_SESSIONS, Math.floor(number) || 1));
  const focus = FOCUS_SEQUENCE[safeNumber - 1];
  const base: RepairSessionSpec = { number: safeNumber, focus, ...FOCUS_COPY[focus] };
  if (focus !== 'mixed') return base;

  const weak = weakestKinds(plan, safeNumber);
  if (!weak.length) return base;

  const names = weak.map((k) => KIND_LABEL[k]).join(' and ');
  return {
    ...base,
    kinds: weak,
    label: `Repeat: ${names}`,
    description: `You're missing ${names.toLowerCase()} drills more than the rest — this session repeats just those until it holds.`,
  };
}

export function ensureRepairPlan(input: {
  diagnosisAt: string;
  username: string;
  category: EndgameCategory;
}): RepairPlanState {
  const current = get(store);
  if (
    current?.diagnosisAt === input.diagnosisAt &&
    current.username.toLowerCase() === input.username.toLowerCase() &&
    current.category === input.category
  ) return current;

  const next: RepairPlanState = {
    ...input,
    startedAt: new Date().toISOString(),
    sessions: {},
  };
  store.set(next);
  scheduleSync();
  return next;
}

export function completedSessionCount(plan: RepairPlanState | null | undefined): number {
  if (!plan) return 0;
  return Object.values(plan.sessions).filter((session) => !!session.completedAt).length;
}

export function currentSessionNumber(plan: RepairPlanState | null | undefined): number {
  return Math.min(REPAIR_PLAN_SESSIONS, completedSessionCount(plan) + 1);
}

/** The diagnosis and first prescribed session are the free proof of value. */
export function canAccessRepairSession(session: number, premium: boolean): boolean {
  const safeSession = Math.max(1, Math.min(REPAIR_PLAN_SESSIONS, Math.floor(session) || 1));
  return safeSession === 1 || premium;
}

export function recordRepairDrill(input: {
  diagnosisAt: string;
  username: string;
  category: EndgameCategory;
  session: number;
  correct: boolean;
  kind: DrillKind;
}): { record: RepairSessionRecord; justCompleted: boolean } {
  const plan = ensureRepairPlan(input);
  const key = String(Math.max(1, Math.min(REPAIR_PLAN_SESSIONS, input.session)));
  const existing = plan.sessions[key];
  if (existing?.completedAt) return { record: existing, justCompleted: false };

  const now = new Date().toISOString();
  const attempts = Math.min(REPAIR_SESSION_DRILLS, (existing?.attempts ?? 0) + 1);
  const priorKind = existing?.byKind?.[input.kind] ?? { attempts: 0, correct: 0 };
  const byKind: RepairSessionRecord['byKind'] = {
    ...existing?.byKind,
    [input.kind]: {
      attempts: priorKind.attempts + 1,
      correct: priorKind.correct + (input.correct ? 1 : 0),
    },
  };
  const record: RepairSessionRecord = {
    attempts,
    correct: Math.min(attempts, (existing?.correct ?? 0) + (input.correct ? 1 : 0)),
    startedAt: existing?.startedAt ?? now,
    completedAt: attempts >= REPAIR_SESSION_DRILLS ? now : null,
    byKind,
  };

  store.set({ ...plan, sessions: { ...plan.sessions, [key]: record } });
  scheduleSync();
  return { record, justCompleted: !existing?.completedAt && !!record.completedAt };
}

export function repairPlanStorageKey(): string {
  return KEY;
}
