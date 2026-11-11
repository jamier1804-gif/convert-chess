// Whether a leak is shrinking: each finished report is kept as a snapshot (the player's number and how far from their
// peers it was, per skill), and a later report is set against the newest snapshot at least a few days older, so the
// comparison is with "last week" and not with ten minutes ago. Kept per account and speed choice, in this browser and,
// signed in, in the synced progress blob (stores/progressSync.ts), so it follows the player to another device.
import type { SkillId, SkillReport, Verdict } from './skills';

export const REVIEW_PROGRESS_KEY = 'cc-review-progress-v1';
const KEY = REVIEW_PROGRESS_KEY;
/** How old a snapshot has to be to count as "last time". */
export const MIN_GAP_DAYS = 5;
const MAX_SNAPSHOTS = 12;
/** Accounts/speed choices kept, the most recently reviewed first. */
const MAX_TRACKED = 8;
const DAY = 86_400_000;

export interface SkillMark { you: string; z: number; verdict: Verdict }
export interface Snapshot {
  /** When it was taken, epoch ms. */
  t: number;
  /** The newest game in it: a report with no new games is not a new snapshot. */
  newest: string;
  games: number;
  skills: Partial<Record<SkillId, SkillMark>>;
}
export interface Change { before: SkillMark; after: SkillMark; since: number; better: boolean | null }

export function snapshotOf(report: SkillReport, newest: string, now: number): Snapshot {
  const skills: Snapshot['skills'] = {};
  for (const s of report.skills) if (s.verdict !== 'unknown') skills[s.id] = { you: s.you, z: s.z, verdict: s.verdict };
  return { t: now, newest, games: report.games, skills };
}

/** Add a snapshot, unless nothing new has been played since the last one (then it replaces it, keeping its date). */
export function addSnapshot(list: Snapshot[], snap: Snapshot): Snapshot[] {
  const last = list[list.length - 1];
  if (last && last.newest === snap.newest) return [...list.slice(0, -1), { ...snap, t: last.t }];
  return [...list, snap].slice(-MAX_SNAPSHOTS);
}

/** The snapshot to compare with: the newest one at least MIN_GAP_DAYS old. */
export function baselineOf(list: Snapshot[], now: number): Snapshot | null {
  for (let i = list.length - 1; i >= 0; i--) if (now - list[i].t >= MIN_GAP_DAYS * DAY) return list[i];
  return null;
}

/**
 * Each skill's change since the baseline. Better or worse is judged against peers (z), which takes the size of the
 * sample into account; a move of under half a standard error is called no change (null).
 */
export function changesSince(report: SkillReport, base: Snapshot | null): Partial<Record<SkillId, Change>> {
  const out: Partial<Record<SkillId, Change>> = {};
  if (!base) return out;
  for (const s of report.skills) {
    const before = base.skills[s.id];
    if (!before || s.verdict === 'unknown') continue;
    const dz = s.z - before.z;
    out[s.id] = { before, after: { you: s.you, z: s.z, verdict: s.verdict }, since: base.t, better: Math.abs(dz) < 0.5 ? null : dz > 0 };
  }
  return out;
}

export type SnapshotStore = Record<string, Snapshot[]>;
type Stored = SnapshotStore;
function read(): Stored {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Stored) : {};
  } catch {
    return {};
  }
}
export function loadSnapshots(account: string): Snapshot[] {
  const list = read()[account];
  return Array.isArray(list) ? list : [];
}
export function saveSnapshot(account: string, snap: Snapshot): Snapshot[] {
  const all = read();
  const next = addSnapshot(all[account] ?? [], snap);
  replaceSnapshotStore(mergeSnapshotStores({ ...all, [account]: next }, {}));
  return next;
}

/** Everything kept in this browser, for the synced blob. */
export function readSnapshotStore(): SnapshotStore {
  return read();
}
export function replaceSnapshotStore(store: SnapshotStore): void {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* storage full or blocked */ }
}

/**
 * Two devices' snapshots, merged: each account's lists joined by date (the same snapshot on both counts once), the
 * newest MAX_SNAPSHOTS kept, and only the MAX_TRACKED most recently reviewed accounts.
 */
export function mergeSnapshotStores(local: SnapshotStore | undefined, server: SnapshotStore | undefined): SnapshotStore {
  const out: SnapshotStore = {};
  for (const key of new Set([...Object.keys(local ?? {}), ...Object.keys(server ?? {})])) {
    const byT = new Map<number, Snapshot>();
    for (const s of [...(server?.[key] ?? []), ...(local?.[key] ?? [])]) if (s && typeof s.t === 'number') byT.set(s.t, s);
    const list = [...byT.values()].sort((a, b) => a.t - b.t).slice(-MAX_SNAPSHOTS);
    if (list.length) out[key] = list;
  }
  const keep = Object.keys(out).sort((a, b) => out[b][out[b].length - 1].t - out[a][out[a].length - 1].t).slice(0, MAX_TRACKED);
  return Object.fromEntries(keep.map((k) => [k, out[k]]));
}
