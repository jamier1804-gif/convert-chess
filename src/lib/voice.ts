// Short feedback lines for the lessons and the games. There is one voice: a
// person talking to you, plain and warm. These only ever replace a headline;
// the chess explanation under it is separate.

// Deterministic so a line doesn't change every time the component re-renders.
function pick<T>(lines: readonly T[], seed: number): T {
  return lines[Math.abs(Math.trunc(seed)) % lines.length];
}

const WRONG = ['Not quite.', 'Not that one.', 'Close, but not quite.'];
const RIGHT = ['Yes, that’s the move.', 'That’s it.', 'Nice, that’s right.', 'Correct.'];

export function wrongLine(seed: number, san?: string | null): string {
  return san ? `${san} isn’t the move here.` : pick(WRONG, seed);
}

export function rightLine(seed: number): string {
  return pick(RIGHT, seed);
}

export function retryLine(): string {
  return 'Have another look at the idea above and try again.';
}

// Maia, the opponent in Convert It and Hold the Draw. She never resigns, so
// these say what happened in the round without any pronoun.
const MAIA_AFTER: Record<string, readonly string[]> = {
  converted: [
    'Maia kept fighting, but you kept the win.',
    'Nice conversion. No half points given away.',
    'Maia made it hard, and you got the job done.',
    'Good technique: the win made it all the way home.',
  ],
  blundered: [
    'The win slipped away that time. Have another go.',
    'That winning position deserved better. Run it back.',
    'Maia found the swindle. Try again.',
    'So close: the win was there. We can go again.',
  ],
  mated: [
    'Maia found checkmate. Time for a rematch.',
    'That went from winning to mated fast. Go again.',
    'Maia turned it around and mated. Try again.',
  ],
  timeout: [
    'Time ran out first. Maia survives.',
    'The clock got there before the win did.',
    'Maia never resigns, so the clock decided this one.',
  ],
  held: [
    'Maia tried everything and the draw held.',
    'All that pressure, and still a draw. Nice defending.',
    'Half a point secured.',
    'You held the draw. Well done.',
  ],
  moveCap: [
    'You held the draw all the way to the move limit.',
    'The move limit arrived and the draw held. Great defending.',
    'Maia kept pressing, and you held on to the end.',
  ],
  cracked: [
    'The draw slipped away that time. Maia found the chance.',
    'The defence cracked. Have another go.',
    'Maia found a way through, and the half point got away.',
    'That draw was hanging on. Maia finally found an opening.',
  ],
};

/** Stable variety across positions without changing a reaction on re-render. */
export function reactionSeed(value: string | number): number {
  return Array.from(String(value)).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0);
}

/** Maia's reaction to how a round ended. */
export function maiaLine(outcome: string, seed: number): string | null {
  const lines = MAIA_AFTER[outcome];
  return lines ? pick(lines, seed) : null;
}

/** What Maia is doing while she thinks, as the side that's defending or attacking. */
export function maiaThinking(side: 'defending' | 'pressing'): string {
  return side === 'defending' ? 'Maia is defending…' : 'Maia is pressing…';
}

const REACTIONS = {
  correctSafe: ['Yes, that one’s safe.', 'Right: nothing goes wrong there.', 'Good read, it holds.', 'Correct, it’s safe.'],
  correctBlunder: ['Yes, that’s a blunder. Good catch.', 'Spotted: that one loses.', 'Right, that move gives it away.', 'Good eye, it’s a blunder.'],
  wrongBlunder: ['That one’s actually safe.', 'Not a blunder: it holds.', 'It looks risky, but it’s fine.', 'Safe, in fact.'],
  wrongSafe: ['That one’s actually a blunder.', 'Careful: that move loses.', 'It looks fine, but it isn’t safe.', 'Not safe: there’s a refutation.'],
} as const;

/** A short reaction for the player's actual answer and the verdict. */
export function judgeReaction(wasSafe: boolean, correct: boolean, seed: number): string {
  const pool = correct
    ? (wasSafe ? REACTIONS.correctSafe : REACTIONS.correctBlunder)
    : (wasSafe ? REACTIONS.wrongBlunder : REACTIONS.wrongSafe);
  return pick(pool, seed);
}

const MATE_RUSH_AFTER: Record<string, readonly string[]> = {
  mated: ['Checkmate. Well done.', 'Mate. The king ran out of squares.', 'That’s the mate.'],
  capped: ['The king survived: time ran out before the mate landed.', 'The clock won this round. Run it back.', 'Time ran out first. On to the next.'],
  drawn: ['The mate didn’t land, and the position was drawn.', 'No mate this time: the board found a draw.', 'The win slipped away this round.'],
  stalemate: [
    'Stalemate: no legal moves, but not in check, so it’s a draw.',
    'The king can’t move, but it isn’t in check. That’s stalemate, not mate.',
    'No legal moves isn’t enough: the king needs to be in check.',
  ],
};

/** A line under the Mate Rush round result. */
export function mateRushLine(outcome: string, seed: number): string | null {
  const lines = MATE_RUSH_AFTER[outcome];
  return lines ? pick(lines, seed) : null;
}
