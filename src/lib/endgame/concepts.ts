import type { EndgameType } from './generate';
import type { ConvertType } from './convertIt';
import type { HoldType } from './holdTheDraw';

export const ENDGAME_CONCEPTS = [
  'opposition',
  'square-of-the-pawn',
  'triangulation',
  'rook-behind-pawn',
  'cutting-off-the-king',
  'lucena',
  'philidor',
  'short-side-defense',
  'knight-vs-pawns',
  'bishop-vs-pawns',
  'wrong-coloured-bishop',
  'opposite-coloured-bishops',
  'queen-vs-pawn',
  'queen-vs-rook',
  'queen-coordination',
  'rook-vs-knight',
  'stalemate-resources',
] as const;

export type EndgameConcept = typeof ENDGAME_CONCEPTS[number];

export interface ConceptInfo {
  label: string;
  courseId: string;
  courseTitle: string;
  reason: string;
}

export const CONCEPT_INFO: Record<EndgameConcept, ConceptInfo> = {
  opposition: {
    label: 'Opposition', courseId: 'opposition-key-squares', courseTitle: 'Opposition and Key Squares',
    reason: 'Train the king positioning and key-square patterns that decide pawn endings.',
  },
  'square-of-the-pawn': {
    label: 'Pawn races', courseId: 'square-of-the-pawn', courseTitle: 'The Square of the Pawn',
    reason: 'Learn to judge whether a king can catch a passed pawn without calculating every move.',
  },
  triangulation: {
    label: 'Triangulation', courseId: 'triangulation', courseTitle: 'Triangulation',
    reason: 'Learn how to lose a tempo and hand the opposition back to your opponent.',
  },
  'rook-behind-pawn': {
    label: 'Rook placement behind passed pawns', courseId: 'rook-behind-the-passed-pawn', courseTitle: 'Rook Behind the Passed Pawn',
    reason: 'Practise activating your rook behind passed pawns instead of defending passively.',
  },
  'cutting-off-the-king': {
    label: 'Cutting off the king', courseId: 'cutting-off-the-king', courseTitle: 'Cutting Off the King',
    reason: 'Use the rook as a barrier so your king can take over the position.',
  },
  lucena: {
    label: 'Lucena positions', courseId: 'lucena-position', courseTitle: 'The Lucena Position',
    reason: 'Master bridge-building so you can convert winning rook-and-pawn endings.',
  },
  philidor: {
    label: 'Philidor defence', courseId: 'philidor-position', courseTitle: 'The Philidor Position',
    reason: 'Learn the third-rank defence and when to switch to checks from behind.',
  },
  'short-side-defense': {
    label: 'Active rook defence', courseId: 'short-side-defense', courseTitle: 'Short-Side Defense',
    reason: 'Keep checking distance and activate your rook from the correct side.',
  },
  'knight-vs-pawns': {
    label: 'Knight versus pawns', courseId: 'knight-vs-pawns', courseTitle: 'Knight vs Pawns',
    reason: 'Improve blockade placement and learn when the knight can stop connected pawns.',
  },
  'bishop-vs-pawns': {
    label: 'Bishop versus pawns', courseId: 'bishop-vs-pawns', courseTitle: 'Bishop vs Pawns',
    reason: 'Train diagonal control and promotion-square defence in bishop endings.',
  },
  'wrong-coloured-bishop': {
    label: 'Wrong-coloured bishop endings', courseId: 'wrong-bishop', courseTitle: 'The Wrong-Coloured Bishop',
    reason: 'Recognise the rook-pawn fortress and get the defending king to the right corner.',
  },
  'opposite-coloured-bishops': {
    label: 'Opposite-coloured bishop endings', courseId: 'opposite-bishops', courseTitle: 'Opposite-Coloured Bishops',
    reason: 'Learn the blockades and drawing setups that neutralise extra pawns.',
  },
  'queen-vs-pawn': {
    label: 'Queen versus advanced pawns', courseId: 'queen-vs-pawn-7th', courseTitle: 'Queen vs Pawn on the 7th',
    reason: 'Practise checking patterns and the fortress exceptions near promotion.',
  },
  'queen-vs-rook': {
    label: 'Queen versus rook', courseId: 'basic-checkmates', courseTitle: 'Basic Checkmates',
    reason: 'Reinforce queen-and-king coordination before returning to this conversion pattern.',
  },
  'queen-coordination': {
    label: 'Queen mating technique', courseId: 'basic-checkmates', courseTitle: 'Basic Checkmates',
    reason: 'Sharpen queen-and-king coordination and practise finishing without stalemate.',
  },
  'rook-vs-knight': {
    label: 'Rook versus knight', courseId: 'basic-checkmates', courseTitle: 'Basic Checkmates',
    reason: 'Reinforce rook-and-king coordination before returning to this conversion pattern.',
  },
  'stalemate-resources': {
    label: 'Stalemate and fortress resources', courseId: 'stalemate-perpetual', courseTitle: 'Stalemate and Perpetual Resources',
    reason: 'Spot the defensive resources that save positions despite a material deficit.',
  },
};

const CONCEPT_SET = new Set<string>(ENDGAME_CONCEPTS);

/**
 * Concepts whose skill is colour-independent — a mirrored/colour-swapped
 * version (see mirrorFen.ts) is still a valid, meaningful rep. Deliberately
 * excludes colour-dependent archetypes like wrong-coloured-bishop and
 * opposite-coloured-bishops, where flipping the board breaks the point of
 * the position.
 */
export const MIRROR_SAFE_CONCEPTS = new Set<EndgameConcept>([
  'opposition',
  'triangulation',
  'lucena',
  'philidor',
  'cutting-off-the-king',
  'short-side-defense',
]);

/**
 * Concepts with no reachable position source inside /train's pools today —
 * only Mate Rush's procedural generator produces them, and Mate Rush isn't
 * one of /train's drill kinds. Excluded from spaced-repetition auto-enroll
 * until /train grows a mate kind (or these get a pool of their own).
 */
export const REVIEW_UNREACHABLE_CONCEPTS = new Set<EndgameConcept>([
  'cutting-off-the-king',
  'queen-coordination',
]);

export function asEndgameConcept(value: unknown): EndgameConcept | null {
  return typeof value === 'string' && CONCEPT_SET.has(value) ? value as EndgameConcept : null;
}

export function conceptFromPuzzle(themes: readonly string[] = []): EndgameConcept | null {
  const t = new Set(themes);
  if (t.has('queenRookEndgame')) return 'queen-vs-rook';
  if (t.has('pawnEndgame') && t.has('zugzwang')) return 'triangulation';
  if (t.has('pawnEndgame') && (t.has('advancedPawn') || t.has('promotion'))) return 'square-of-the-pawn';
  if (t.has('rookEndgame') && (t.has('advancedPawn') || t.has('promotion'))) return 'rook-behind-pawn';
  if (t.has('queenEndgame') && (t.has('advancedPawn') || t.has('promotion'))) return 'queen-vs-pawn';
  if (t.has('knightEndgame')) return 'knight-vs-pawns';
  if (t.has('bishopEndgame')) return 'bishop-vs-pawns';
  return null;
}

export const CONVERT_CONCEPT: Record<ConvertType, EndgameConcept> = {
  'rook-pawn-vs-rook': 'lucena',
  'up-pawn-rook-endgame': 'rook-behind-pawn',
  'up-exchange-pieces': 'rook-vs-knight',
  'queen-vs-rook': 'queen-vs-rook',
};

export const HOLD_CONCEPT: Record<HoldType, EndgameConcept> = {
  philidor_rook_defence: 'philidor',
  passive_vs_active_rook: 'short-side-defense',
  wrong_bishop_rook_pawn: 'wrong-coloured-bishop',
  fortress: 'stalemate-resources',
  opposite_coloured_bishops: 'opposite-coloured-bishops',
  stalemate_resource: 'stalemate-resources',
  pawn_ending_opposition: 'opposition',
};

export const MATE_CONCEPT: Record<EndgameType, EndgameConcept> = {
  KQ: 'queen-coordination',
  KR: 'cutting-off-the-king',
  K2R: 'cutting-off-the-king',
  KRQ: 'queen-coordination',
};
