import index from './data/practice-difficulty-index.json';
import { UNSCORED_BAND } from './difficultyScore';

interface DifficultyIndex {
  version: number;
  engine: string;
  depth: number;
  dtz: null;
  dtm: null;
  modes: {
    'convert-it': Record<string, number>;
    'safe-or-blunder': Record<string, number>;
    mastery: Record<string, number>;
  };
}

const data = index as DifficultyIndex;

/** Measured band, or null when this position was not scored. Null is not a rank. */
export function measuredBand(mode: keyof DifficultyIndex['modes'], id: string): number | null {
  const band = data.modes[mode]?.[id];
  return typeof band === 'number' ? band : null;
}

/**
 * Band for ordering. Unscored positions share UNSCORED_BAND so they stay in
 * incoming order and are not pretended to be the easiest.
 */
export function bandOrUnscored(mode: keyof DifficultyIndex['modes'], id: string): number {
  return measuredBand(mode, id) ?? UNSCORED_BAND;
}

export function convertItDifficulty(entry: { id: string }): number {
  return bandOrUnscored('convert-it', entry.id);
}

export function safeOrBlunderDifficulty(entry: { id: string | number }): number {
  return bandOrUnscored('safe-or-blunder', String(entry.id));
}

export function masteryDifficulty(id: string): number {
  return bandOrUnscored('mastery', id);
}

export function difficultyIndexMeta(): Pick<DifficultyIndex, 'version' | 'engine' | 'depth' | 'dtz' | 'dtm'> {
  return { version: data.version, engine: data.engine, depth: data.depth, dtz: data.dtz, dtm: data.dtm };
}
