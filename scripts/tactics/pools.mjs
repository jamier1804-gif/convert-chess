// Every tactics practice pool: which Lichess themes it needs, and which
// detector must confirm the pattern on the first move. Lesson text lives in
// src/lib/tactics/catalog.ts and names a pool by its id here.
import * as D from '../../src/lib/tactics/detect.ts';
import * as ST from '../../src/lib/strategy/detect.ts';

/** Anything the Tactics courses teach, found on the first move, plus a mate. For opening puzzles, which can be about any of them. */
const ANY_TACTIC = D.anyTactic;
/** An opening puzzle from a family of openings (Lichess' OpeningTags), confirmed to be a pattern we teach. */
const inOpening = (id, family) => ({ id, tags: ['opening'], opening: [family], classify: ANY_TACTIC });

/** For a pattern with no detector of its own, Lichess's theme tag is the proof; the note says only what the tag says. */
const tagged = (note) => () => note;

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

  // The first lesson of all: is it defended? Then taking a bigger piece with a smaller one.
  { id: 'hanging-piece', tags: ['hangingPiece'], classify: D.hangingPiece, maxPlies: 4, lastBin: 1000, perBin: 4 },
  { id: 'trade-up', tags: ['advantage'], classify: D.tradeUp, maxPlies: 4, lastBin: 1200, perBin: 3 },

  { id: 'mate-smothered', tags: ['smotheredMate'], classify: D.smotheredMate, ...RARE },
  { id: 'mate-arabian', tags: ['arabianMate'], classify: D.checkmate, ...RARE },
  { id: 'mate-anastasia', tags: ['anastasiaMate'], classify: D.checkmate, ...RARE },
  { id: 'mate-boden', tags: ['bodenMate'], classify: D.checkmate, ...RARE },
  { id: 'mate-hook', tags: ['hookMate'], classify: D.checkmate, ...RARE },

  // Forced mates, and giving something up to get one.
  { id: 'mate-two', tags: ['mateIn2'], classify: D.mateIn(2), lastBin: 1500, perBin: 3 },
  { id: 'mate-three', tags: ['mateIn3'], classify: D.mateIn(3), lastBin: 1700, perBin: 3 },
  { id: 'sacrifice-mate', tags: ['sacrifice', 'mate'], classify: D.sacrificeMate, maxPlies: 6, lastBin: 1900, perBin: 3 },

  // Second wave: tactics the Lichess tags name, for the thin courses and one new one.
  // One defender, two jobs: confirmed by the detector, from the deflection and capturing-the-defender tags.
  { id: 'overloaded', tags: ['deflection'], classify: D.overloaded, lastBin: 1900, perBin: 3 },
  { id: 'overloaded-cd', tags: ['capturingDefender'], classify: D.overloaded, lastBin: 1900, perBin: 3 },
  { id: 'deflection', tags: ['deflection'], classify: tagged('A deflection: the key piece is dragged away from the job it was doing.'), lastBin: 1700, perBin: 3 },
  { id: 'decoy', tags: ['attraction'], classify: tagged('A decoy: a piece is lured to a square where it can be attacked.'), lastBin: 1700, perBin: 3 },
  { id: 'trapped-piece', tags: ['trappedPiece'], classify: tagged('A trapped piece: it has nowhere safe to go, so it is lost.'), lastBin: 1500, perBin: 3 },
  { id: 'exposed-king', tags: ['exposedKing', 'sacrifice'], classify: tagged('The king has lost its cover, so an attack on it is hard to stop.'), lastBin: 1900, perBin: 3 },
  { id: 'zwischenzug', tags: ['intermezzo'], classify: tagged('An in-between move: a check or threat that comes before the expected recapture.'), lastBin: 1800, perBin: 3 },
  { id: 'interference', tags: ['interference'], classify: tagged('Interference: a piece lands on the line between a defender and what it guards.'), ...RARE, lastBin: 1900, perBin: 3 },
  { id: 'clearance', tags: ['clearance'], classify: tagged('Clearance: a piece moves away to open a line for another one.'), lastBin: 1800, perBin: 3 },
  { id: 'xray', tags: ['xRayAttack'], classify: tagged('An x-ray: a piece attacks through another one.'), lastBin: 1800, perBin: 3 },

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
  // The Queen's pawn openings, by their idea.
  inOpening('open-qga', 'Queens_Gambit_Accepted'),
  inOpening('open-slav', 'Slav_Defense'),
  inOpening('open-nimzo', 'Nimzo-Indian_Defense'),
  inOpening('open-kid', 'Kings_Indian_Defense'),
  inOpening('open-dutch', 'Dutch_Defense'),
  { ...inOpening('open-london', 'London_System'), ...RARE },

  // The popular openings by main variation: one course each, a lesson per variation. Smaller families accept less-played puzzles.
  { ...inOpening('open-italian-two-knights', 'Italian_Game_Two_Knights_Defense'), ...RARE },
  { ...inOpening('open-italian-pianissimo', 'Italian_Game_Giuoco_Pianissimo'), ...RARE },
  { ...inOpening('open-evans', 'Italian_Game_Evans_Gambit'), ...RARE },
  { ...inOpening('open-ruy-berlin', 'Ruy_Lopez_Berlin_Defense'), ...RARE },
  { ...inOpening('open-ruy-morphy', 'Ruy_Lopez_Morphy_Defense'), ...RARE },
  { ...inOpening('open-ruy-steinitz', 'Ruy_Lopez_Steinitz_Defense'), ...RARE },
  { ...inOpening('open-sic-najdorf', 'Sicilian_Defense_Najdorf_Variation'), ...RARE },
  { ...inOpening('open-sic-dragon', 'Sicilian_Defense_Dragon_Variation'), ...RARE },
  { ...inOpening('open-sic-alapin', 'Sicilian_Defense_Alapin_Variation'), ...RARE },
  { ...inOpening('open-sic-morra', 'Sicilian_Defense_Smith-Morra_Gambit'), ...RARE },
  { ...inOpening('open-fr-advance', 'French_Defense_Advance_Variation'), ...RARE },
  { ...inOpening('open-fr-exchange', 'French_Defense_Exchange_Variation'), ...RARE },
  { ...inOpening('open-fr-winawer', 'French_Defense_Winawer_Variation'), ...RARE },
  { ...inOpening('open-fr-tarrasch', 'French_Defense_Tarrasch_Variation'), ...RARE },
  { ...inOpening('open-ck-advance', 'Caro-Kann_Defense_Advance_Variation'), ...RARE },
  { ...inOpening('open-ck-classical', 'Caro-Kann_Defense_Classical_Variation'), ...RARE },
  { ...inOpening('open-ck-panov', 'Caro-Kann_Defense_Panov_Attack'), ...RARE },
  { ...inOpening('open-semi-slav', 'Semi-Slav_Defense'), ...RARE },
  { ...inOpening('open-kia', 'Kings_Indian_Attack'), ...RARE },
  { ...inOpening('open-london-acc', 'Queens_Pawn_Game_Accelerated_London_System'), ...RARE },

  // Second wave: the thin courses get more variations, the traps get more traps, and opening tactics get two more patterns.
  { ...inOpening('open-colle', 'Queens_Pawn_Game_Colle_System'), ...RARE },
  { ...inOpening('open-tromp', 'Trompowsky_Attack'), ...RARE },
  { ...inOpening('open-kid-normal', 'Kings_Indian_Defense_Normal_Variation'), ...RARE },
  { ...inOpening('open-kid-orthodox', 'Kings_Indian_Defense_Orthodox_Variation'), ...RARE },
  { ...inOpening('open-kid-fianchetto', 'Kings_Indian_Defense_Fianchetto_Variation'), ...RARE },
  { ...inOpening('open-giuoco-piano', 'Italian_Game_Giuoco_Piano'), ...RARE },
  { ...inOpening('open-scotch-gambit', 'Italian_Game_Scotch_Gambit'), ...RARE },
  { ...inOpening('open-qgd-exchange', 'Queens_Gambit_Declined_Exchange_Variation'), ...RARE },
  { ...inOpening('open-albin', 'Queens_Gambit_Declined_Albin_Countergambit'), ...RARE },
  { ...inOpening('open-catalan', 'Catalan_Opening'), ...RARE },
  { ...inOpening('open-englund', 'Englund_Gambit'), ...RARE },
  { ...inOpening('open-stafford', 'Russian_Game_Stafford_Gambit'), ...RARE },
  { id: 'opening-fork', tags: ['opening', 'fork'], classify: D.anyOf(D.fork(['n', 'p', 'q', 'b', 'r'])) },
  { id: 'opening-pin', tags: ['opening', 'pin'], classify: D.anyOf(D.pin(true), D.pin(false), D.skewer) },
  { id: 'opening-discovered', tags: ['opening'], classify: D.anyOf(D.discoveredAttack, D.discoveredCheck, D.doubleCheck) },

  // Strategy: quiet moves, where the engine-checked best move is a strategic idea.
  { id: 'strat-outpost', tags: ['quietMove'], classify: ST.knightToOutpost, ...RARE },
  { id: 'strat-open-file', tags: ['quietMove'], classify: ST.rookToOpenFile, ...RARE },
  { id: 'strat-seventh', tags: ['quietMove'], classify: ST.rookToSeventh, ...RARE },
  { id: 'strat-pawn-break', tags: ['quietMove'], classify: ST.pawnBreak, ...RARE },
  { id: 'strat-passed-push', tags: ['quietMove'], classify: ST.pushPassedPawn, ...RARE },
];
