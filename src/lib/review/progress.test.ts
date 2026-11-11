import { describe, expect, it } from 'vitest';
import { addSnapshot, baselineOf, changesSince, snapshotOf, type Snapshot } from './progress';
import type { Skill, SkillReport } from './skills';

const DAY = 86_400_000;
const skill = (id: Skill['id'], you: string, z: number, verdict: Skill['verdict'] = 'normal'): Skill =>
  ({ id, label: id, measures: '', you, peers: '20%', line: '', verdict, z, chart: null });
const report = (skills: Skill[]): SkillReport => ({ games: 30, skills, peerLabel: 'players rated 800–1000', rating: 900 });

describe('report snapshots', () => {
  it('keeps only skills with a verdict', () => {
    const s = snapshotOf(report([skill('time', '33%', -2.1, 'weakness'), skill('convert', '–', 0, 'unknown')]), 'g1', 0);
    expect(Object.keys(s.skills)).toEqual(['time']);
  });

  it('replaces the last snapshot when no new game was played, keeping its date', () => {
    const a = snapshotOf(report([skill('time', '33%', -2)]), 'g1', 0);
    const b = snapshotOf(report([skill('time', '30%', -1.5)]), 'g1', 3 * DAY);
    const list = addSnapshot([a], b);
    expect(list).toHaveLength(1);
    expect(list[0].t).toBe(0);
    expect(list[0].skills.time?.you).toBe('30%');
    expect(addSnapshot(list, snapshotOf(report([]), 'g2', 4 * DAY))).toHaveLength(2);
  });

  it('compares with the newest snapshot that is at least five days old', () => {
    const list: Snapshot[] = [0, 2, 8].map((d, i) => snapshotOf(report([skill('time', `${40 - i}%`, -2)]), `g${i}`, d * DAY));
    expect(baselineOf(list, 10 * DAY)?.t).toBe(2 * DAY);
    expect(baselineOf(list, 4 * DAY)).toBeNull();
  });

  it('calls a skill better or worse by how far it moved against peers', () => {
    const base = snapshotOf(report([skill('time', '33%', -2.2, 'weakness'), skill('blunders', '1 in 18 moves', 0.1), skill('opening', '50%', 0)]), 'g1', 0);
    const now = report([skill('time', '21%', -0.4), skill('blunders', '1 in 14 moves', -1.2), skill('opening', '51%', 0.2), skill('endgame', '1 in 20 moves', 0)]);
    const c = changesSince(now, base);
    expect(c.time).toMatchObject({ better: true, before: { you: '33%' }, after: { you: '21%' } });
    expect(c.blunders?.better).toBe(false);
    expect(c.opening?.better).toBeNull();
    expect(c.endgame).toBeUndefined(); // nothing to compare with
    expect(changesSince(now, null)).toEqual({});
  });
});

describe('snapshots across devices', () => {
  it('joins two devices by date, keeping one copy of the same snapshot', async () => {
    const { mergeSnapshotStores } = await import('./progress');
    const at = (d: number, you: string) => snapshotOf(report([skill('time', you, -1)]), `g${d}`, d * DAY);
    const phone = { 'chesscom:me:all:30': [at(1, '40%'), at(9, '30%')] };
    const laptop = { 'chesscom:me:all:30': [at(1, '40%'), at(5, '35%')], 'lichess:me:all:30': [at(2, '20%')] };
    const merged = mergeSnapshotStores(phone, laptop);
    expect(merged['chesscom:me:all:30'].map((s) => s.t / DAY)).toEqual([1, 5, 9]);
    expect(merged['lichess:me:all:30']).toHaveLength(1);
    expect(mergeSnapshotStores(undefined, laptop)).toEqual(laptop);
  });
});
