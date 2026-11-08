// Every tactics practice pool: which Lichess themes it needs, and which
// detector must confirm the pattern on the first move. Lesson text lives in
// src/lib/tactics/catalog.ts and names a pool by its id here.
import * as D from '../../src/lib/tactics/detect.ts';
import * as ST from '../../src/lib/strategy/detect.ts';

/** Anything the Tactics courses teach, found on the first move, plus a mate. For opening puzzles, which can be about any of them. */
const ANY_TACTIC = D.anyOf(
  D.checkmate, D.doubleCheck, D.discoveredCheck,
  D.fork(['n', 'p', 'q', 'b', 'r']), D.pin(true), D.pin(false), D.skewer, D.discoveredAttack,
);
/** An opening puzzle from a family of openings (Lichess' OpeningTags), confirmed to be a pattern we teach. */
const inOpening = (id, family) => ({ id, tags: ['opening'], opening: [family], classify: ANY_TACTIC });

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

  // Opening basics: tactics from the opening phase, then one pool per opening.
  { id: 'opening-f7', tags: ['opening', 'attackingF2F7'], classify: D.takesOnF7 },
  { id: 'opening-mate', tags: ['opening', 'mate'], classify: D.checkmate, maxPlies: 6 },
  { id: 'opening-material', tags: ['opening'], classify: D.anyOf(D.fork(['n', 'p', 'q', 'b', 'r']), D.pin(true), D.pin(false), D.skewer, D.discoveredAttack) },

  inOpening('open-italian', 'Italian_Game'),
  inOpening('open-ruy-lopez', 'Ruy_Lopez'),
  inOpening('open-scotch', 'Scotch_Game'),
  inOpening('open-sicilian', 'Sicilian_Defense'),
  inOpening('open-french', 'French_Defense'),
  inOpening('open-caro-kann', 'Caro-Kann_Defense'),
  inOpening('open-scandinavian', 'Scandinavian_Defense'),
  inOpening('open-qgd', 'Queens_Gambit_Declined'),

  // Strategy: quiet moves, where the engine-checked best move is a strategic idea.
  { id: 'strat-outpost', tags: ['quietMove'], classify: ST.knightToOutpost, ...RARE },
  { id: 'strat-open-file', tags: ['quietMove'], classify: ST.rookToOpenFile, ...RARE },
  { id: 'strat-seventh', tags: ['quietMove'], classify: ST.rookToSeventh, ...RARE },
];
