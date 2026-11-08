// Every tactics practice pool: which Lichess themes it needs, and which
// detector must confirm the pattern on the first move. Lesson text lives in
// src/lib/tactics/catalog.ts and names a pool by its id here.
import * as D from '../../src/lib/tactics/detect.ts';

/** Rare patterns have few puzzles, so they accept less-played ones. */
const RARE = { minPopularity: 70, minPlays: 100, maxDeviation: 110 };

export const POOLS = [
  { id: 'fork-knight', tags: ['fork'], classify: D.fork(['n']) },
  { id: 'fork-pawn', tags: ['fork'], classify: D.fork(['p']) },
  { id: 'fork-queen', tags: ['fork'], classify: D.fork(['q']) },
  { id: 'fork-bishop-rook', tags: ['fork'], classify: D.fork(['b', 'r']) },

  { id: 'pin-king', tags: ['pin'], classify: D.pin(true) },
  { id: 'pin-valuable', tags: ['pin'], classify: D.pin(false) },
  { id: 'skewer', tags: ['skewer'], classify: D.skewer },

  { id: 'discovered-check', tags: ['discoveredCheck'], classify: D.discoveredCheck },
  { id: 'discovered-attack', tags: ['discoveredAttack'], classify: D.discoveredAttack },
  { id: 'double-check', tags: ['doubleCheck'], classify: D.doubleCheck },

  { id: 'back-rank-1', tags: ['backRankMate', 'mateIn1'], classify: D.backRankMate(1) },
  { id: 'back-rank-2', tags: ['backRankMate', 'mateIn2'], classify: D.backRankMate(3) },
  { id: 'back-rank-3', tags: ['backRankMate', 'mateIn3'], classify: D.backRankMate(5) },

  { id: 'remove-defender', tags: ['capturingDefender'], classify: D.removeDefender },

  { id: 'mate-smothered', tags: ['smotheredMate'], classify: D.smotheredMate, ...RARE },
  { id: 'mate-arabian', tags: ['arabianMate'], classify: D.checkmate, ...RARE },
  { id: 'mate-anastasia', tags: ['anastasiaMate'], classify: D.checkmate, ...RARE },
  { id: 'mate-boden', tags: ['bodenMate'], classify: D.checkmate, ...RARE },
  { id: 'mate-hook', tags: ['hookMate'], classify: D.checkmate, ...RARE },
];
