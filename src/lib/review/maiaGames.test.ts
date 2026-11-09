import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadMaiaGames, maiaName, newMaiaGameId, saveMaiaGame, toRawGame, PLAYER_NAME, type MaiaGameRecord } from './maiaGames';

const record = (over: Partial<MaiaGameRecord> = {}): MaiaGameRecord => ({
  id: newMaiaGameId(), pgn: '1. e4 e5 *', color: 'white', elo: 1500, result: '1-0', termination: 'checkmate', playedAt: '2026-11-09T10:00:00.000Z', ...over,
});

// The tests run in Node, so the two browser storages are stood in for.
const fakeStorage = (): Storage => {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => { data.delete(key); },
    setItem: (key, value) => { data.set(key, String(value)); },
  };
};
beforeEach(() => { vi.stubGlobal('localStorage', fakeStorage()); vi.stubGlobal('sessionStorage', fakeStorage()); });

describe('a game against Maia, shaped for the Review page', () => {
  it('puts the player on the side they had, and Maia opposite', () => {
    const white = toRawGame(record({ color: 'white' }));
    expect(white.white).toBe(PLAYER_NAME);
    expect(white.black).toBe('maia 1500');
    const black = toRawGame(record({ color: 'black', result: '0-1' }));
    expect(black.black).toBe(PLAYER_NAME);
    expect(black.white).toBe('maia 1500');
  });
  it('reads the result, and names the opponent for the screen', () => {
    expect(toRawGame(record({ result: '1-0' })).winner).toBe('white');
    expect(toRawGame(record({ result: '0-1' })).winner).toBe('black');
    expect(toRawGame(record({ result: '1/2-1/2' })).winner).toBeNull();
    expect(toRawGame(record({ elo: 1200 })).opponentLabel).toBe(maiaName(1200));
    expect(toRawGame(record()).platform).toBe('maia');
  });
  it('has no site to link to', () => {
    expect(toRawGame(record()).url).toBe('');
  });
});

describe('remembering games', () => {
  it('keeps a finished game for this tab, and across visits only when asked', () => {
    const tabOnly = record();
    saveMaiaGame(tabOnly, false);
    expect(sessionStorage.getItem('cc-maia-games-session')).toContain(tabOnly.id);
    expect(localStorage.getItem('cc-maia-games')).toBeNull();
    const kept = record();
    saveMaiaGame(kept, true);
    expect(localStorage.getItem('cc-maia-games')).toContain(kept.id);
  });
  it('lists the newest first, once each, and keeps only the latest twenty', () => {
    for (let i = 0; i < 25; i++) saveMaiaGame(record({ playedAt: `2026-11-09T10:${String(i).padStart(2, '0')}:00.000Z` }), true);
    const list = loadMaiaGames();
    expect(list.length).toBe(20);
    expect(list[0].playedAt > list[19].playedAt).toBe(true);
    expect(new Set(list.map((r) => r.id)).size).toBe(20);
  });
  it('survives storage that holds nonsense', () => {
    localStorage.setItem('cc-maia-games', '{not json');
    expect(loadMaiaGames()).toEqual([]);
  });
});

describe('watchedGameRecord', () => {
  it('shapes a watched game for review from the chosen side', async () => {
    const { watchedGameRecord, toRawGame } = await import('./maiaGames');
    const record = watchedGameRecord({ id: 'abc', moves: 'f3 e5 g4 Qh4#', whiteElo: 1500, blackElo: 1520, winner: 'black' }, 'white');
    expect(record.result).toBe('0-1');
    expect(record.termination).toBe('checkmate');
    const raw = toRawGame(record);
    expect(raw.white).toBe('you');
    expect(raw.opponentLabel).toBe('Black 1520');
  });
});
