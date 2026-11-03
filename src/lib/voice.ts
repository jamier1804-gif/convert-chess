// Short feedback lines in the site's two voices. 'funny' is the brand voice
// (Gen Z coach); 'classic' keeps the plain wording. These only ever replace
// a headline: the chess explanation under it is the same in both voices.
import type { CoachTone } from '$lib/stores/progress';

const FUNNY_WRONG = [
  'The king spotted a loophole. 💀',
  'The board has filed a complaint.',
  'That move opened the escape hatch.',
  'The enemy king just got a second wind.',
];
const FUNNY_WRONG_SAN = [
  (san: string) => `${san}? That opened the escape hatch. 💀`,
  (san: string) => `${san}? The king spotted a loophole.`,
  (san: string) => `${san}? The board has filed a complaint.`,
  (san: string) => `${san} lets the king off the hook.`,
];
const FUNNY_RIGHT = [
  'Clean. The board has no notes.',
  'That’s the one. The king’s escape plan is revoked.',
  'Textbook. The board is keeping the receipt.',
  'That move came with receipts.',
];

// Deterministic so a line doesn't change every time the component re-renders.
function pick<T>(lines: readonly T[], seed: number): T {
  return lines[Math.abs(Math.trunc(seed)) % lines.length];
}

export function wrongLine(tone: CoachTone, seed: number, san?: string | null): string {
  if (tone === 'classic') return san ? `${san} isn’t the move here.` : 'Not quite.';
  return san ? pick(FUNNY_WRONG_SAN, seed)(san) : pick(FUNNY_WRONG, seed);
}

export function rightLine(tone: CoachTone, seed: number): string {
  return tone === 'classic' ? 'Correct!' : pick(FUNNY_RIGHT, seed);
}

export function retryLine(tone: CoachTone): string {
  return tone === 'classic' ? 'Reread the idea above and try again.' : 'The board has not changed its mind. Reread the idea and run it back.';
}

// Maia, the opponent in Convert It and Hold the Draw, as a character: a
// stubborn human-like player who never resigns and always tries a swindle.
const MAIA_AFTER: Record<string, readonly string[]> = {
  converted: ['Maia ran out of tricks. The position did not.', 'Maia kept fighting. The board had other plans.', 'The king ran out of squares and excuses. 💀'],
  blundered: ['Maia found the draw and is acting like it was the plan.', 'Maia swindled half a point. Shameless, honestly.'],
  mated: ['Maia found the swindle. The position got a plot twist.', 'Maia went from losing to winning. The rematch is already loading.'],
  timeout: ['Maia used every second on the clock. The flag fell first.', 'Maia never resigns. The clock made the decision.'],
  held: ['Maia tried every trick. The draw stayed put.', 'All that pressure, for half a point. Rough.', 'Maia tried everything. Still a draw.'],
  moveCap: ['Maia tried every trick. The draw stayed put.', 'All that pressure, for half a point. Rough.'],
  cracked: ['Maia found one crack and moved in. No mercy. 💀', 'Maia found the gap in the defense. Full point secured.'],
};

/** Maia's reaction to how a round ended, in the funny voice only. */
export function maiaLine(tone: CoachTone, outcome: string, seed: number): string | null {
  const lines = MAIA_AFTER[outcome];
  return tone === 'funny' && lines ? pick(lines, seed) : null;
}

/** What Maia is doing while it thinks, as the side that's defending or attacking. */
export function maiaThinking(tone: CoachTone, side: 'defending' | 'pressing'): string {
  if (tone === 'classic') return side === 'defending' ? 'Maia is defending…' : 'Maia is pressing…';
  return side === 'defending' ? 'Maia is looking for a swindle…' : 'Maia is trying to cook you…';
}

/** Safe or Blunder, when the call was wrong: the headline names what the move really was. */
export function judgeMissLine(tone: CoachTone, wasSafe: boolean): string {
  if (tone === 'classic') return wasSafe ? 'This move is safe!' : "It's a blunder!";
  return wasSafe ? 'It was safe. The move was innocent. Case dismissed.' : 'It’s a blunder. The king found the escape hatch. 💀';
}

const MATE_RUSH_AFTER: Record<string, readonly string[]> = {
  mated: ['Bro lost square privileges.', 'Lights out for the king.', 'Zero legal exits. It’s wraps. ☠️'],
  capped: ['The king survived. The clock did the defending.'],
  drawn: ['The king escaped by one square. The hook was that close. 💀'],
  stalemate: ['No legal moves, no check, no mate. Bro found a loophole. 💀', 'The king dodged mate on a technicality.'],
};

/** A line under the Mate Rush round result, in the funny voice only. */
export function mateRushLine(tone: CoachTone, outcome: string, seed: number): string | null {
  const lines = MATE_RUSH_AFTER[outcome];
  return tone === 'funny' && lines ? pick(lines, seed) : null;
}
