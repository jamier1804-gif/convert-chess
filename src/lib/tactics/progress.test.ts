import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/progressPersistence', () => ({ progressPersistenceEnabled: () => true }));
const store = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });

const { recordSolved, tacticsProgress, lessonDone, tacticsTotals } = await import('./progress');
let value: Record<string, { solved: string[]; firstTry: string[] }> = {};
tacticsProgress.subscribe((v) => { value = v; });

beforeEach(() => { store.clear(); tacticsProgress.set({}); });

describe('tactics progress', () => {
  it('keeps a signed-out visit\'s progress in memory when nothing can be saved', async () => {
    vi.resetModules();
    vi.doMock('$lib/progressPersistence', () => ({ progressPersistenceEnabled: () => false }));
    const guest = await import('./progress');
    let seen: Record<string, { solved: string[] }> = {};
    guest.tacticsProgress.subscribe((v) => { seen = v; });
    guest.recordSolved('forks', 'knight-forks', 'a', true);
    guest.recordSolved('forks', 'knight-forks', 'b', true);
    expect(seen['forks/knight-forks'].solved).toEqual(['a', 'b']);
    expect(store.has('cc-tactics-progress')).toBe(false);
    vi.doUnmock('$lib/progressPersistence');
  });

  it('records a solved puzzle once, however often it is solved', () => {
    recordSolved('forks', 'knight-forks', 'a', true);
    recordSolved('forks', 'knight-forks', 'a', true);
    expect(value['forks/knight-forks']).toEqual({ solved: ['a'], firstTry: ['a'] });
  });

  it('keeps a puzzle solved after a miss out of the first-try list', () => {
    recordSolved('forks', 'knight-forks', 'a', false);
    expect(value['forks/knight-forks']).toEqual({ solved: ['a'], firstTry: [] });
  });

  it('saves to this browser', () => {
    recordSolved('forks', 'knight-forks', 'a', true);
    expect(JSON.parse(store.get('cc-tactics-progress')!)['forks/knight-forks'].solved).toEqual(['a']);
  });

  it('calls a lesson done when every puzzle is solved', () => {
    for (const id of ['a', 'b', 'c']) recordSolved('forks', 'knight-forks', id, true);
    expect(lessonDone(value, 'forks', 'knight-forks', 3)).toBe(true);
    expect(lessonDone(value, 'forks', 'knight-forks', 10)).toBe(false);
  });

  it('totals across lessons', async () => {
    recordSolved('forks', 'knight-forks', 'a', true);
    const totals = tacticsTotals(value);
    expect(totals.puzzlesSolved).toBe(1);
    const { TACTICS_COURSES } = await import('./catalog');
    const lessons = TACTICS_COURSES.flatMap((c) => c.lessons);
    expect(totals.lessons).toBe(lessons.length);
    expect(totals.puzzles).toBe(lessons.reduce((n, l) => n + l.count, 0));
  });
});

describe('sanitizeTacticsProgress', () => {
  it('keeps well-formed lessons and drops everything else', async () => {
    const { sanitizeTacticsProgress } = await import('./progress');
    expect(sanitizeTacticsProgress({
      'forks/knight-forks': { solved: ['a', 7, 'b'], firstTry: ['a', 'zzz'] },
      bad: 'nope', worse: null,
    })).toEqual({ 'forks/knight-forks': { solved: ['a', 'b'], firstTry: ['a'] } });
    expect(sanitizeTacticsProgress([1, 2])).toEqual({});
    expect(sanitizeTacticsProgress(undefined)).toEqual({});
  });

  it('replaces this browser\'s progress with what the account has', async () => {
    const { replaceTacticsProgress, tacticsProgress: progress } = await import('./progress');
    let seen: Record<string, { solved: string[] }> = {};
    progress.subscribe((v) => { seen = v; });
    replaceTacticsProgress({ 'forks/knight-forks': { solved: ['a'], firstTry: [] } });
    expect(seen['forks/knight-forks'].solved).toEqual(['a']);
    expect(JSON.parse(store.get('cc-tactics-progress')!)['forks/knight-forks'].solved).toEqual(['a']);
  });
});

describe('guest handoff at sign-up', () => {
  const session = new Map<string, string>();
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => session.get(k) ?? null, setItem: (k: string, v: string) => void session.set(k, v), removeItem: (k: string) => void session.delete(k) });
  beforeEach(() => session.clear());

  it('unions two progress maps, keeping first-try only for solved puzzles', async () => {
    const { mergeTacticsProgress } = await import('./progress');
    expect(mergeTacticsProgress(
      { 'forks/knight-forks': { solved: ['a', 'b'], firstTry: ['a'] } },
      { 'forks/knight-forks': { solved: ['b', 'c'], firstTry: ['c', 'zzz'] }, 'forks/pawn-forks': { solved: ['p'], firstTry: [] } },
    )).toEqual({
      'forks/knight-forks': { solved: ['a', 'b', 'c'], firstTry: ['a', 'c'] },
      'forks/pawn-forks': { solved: ['p'], firstTry: [] },
    });
  });

  it('parks what a guest solved in memory and folds it into the first sync', async () => {
    // Signed in by the time of the sync, so what this browser saved counts too.
    vi.resetModules();
    vi.doMock('$lib/progressPersistence', () => ({ progressPersistenceEnabled: () => true }));
    const { stashGuestTacticsProgress, readGuestHandoff, tacticsProgressForSync, clearGuestHandoff, tacticsProgress: progress } = await import('./progress');
    progress.set({ 'forks/knight-forks': { solved: ['a'], firstTry: ['a'] } });
    stashGuestTacticsProgress();
    expect(readGuestHandoff()).toEqual({ 'forks/knight-forks': { solved: ['a'], firstTry: ['a'] } });
    // The page reloads after Google sign-in: memory is empty, the account has other lessons.
    progress.set({});
    store.set('cc-tactics-progress', JSON.stringify({ 'forks/pawn-forks': { solved: ['p'], firstTry: [] } }));
    expect(tacticsProgressForSync()).toEqual({
      'forks/pawn-forks': { solved: ['p'], firstTry: [] },
      'forks/knight-forks': { solved: ['a'], firstTry: ['a'] },
    });
    clearGuestHandoff();
    expect(readGuestHandoff()).toEqual({});
  });

  it('parks nothing when the guest solved nothing', async () => {
    const { stashGuestTacticsProgress } = await import('./progress');
    stashGuestTacticsProgress();
    expect(session.size).toBe(0);
  });
});
