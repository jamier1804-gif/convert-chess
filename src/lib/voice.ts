// Short feedback lines in the site's two voices. 'funny' is the brand voice
// (Gen Z coach); 'classic' keeps the plain wording. These only ever replace
// a headline: the chess explanation under it is the same in both voices.
import type { CoachTone } from '$lib/stores/progress';
import safeOrBlunderReactions from '$lib/data/safeOrBlunderReactions.json';

const FUNNY_WRONG = [
  'The board has filed a complaint.',
  'That move did not pass the vibe check.',
  'The position has other plans. 💀',
  'That one needs a second look.',
];
const FUNNY_WRONG_SAN = [
  (san: string) => `${san}? The board has questions. 💀`,
  (san: string) => `${san}? That needs a second look.`,
  (san: string) => `${san}? The board has filed a complaint.`,
  (san: string) => `${san}? The position had other plans.`,
];
const FUNNY_RIGHT = [
  'Clean. The board has no notes.',
  'That’s the one. Nicely spotted.',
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
  converted: [
    'Maia refused to resign. You converted anyway.',
    'Maia kept fighting. You kept the win.',
    'The winning position made it all the way home. Huge W.',
    'Maia brought resistance. You brought the technique.',
    'No donated half points today. Nicely converted.',
    'Maia tried to make it difficult. You got the job done.',
    'The advantage survived contact with Maia. Clean work.',
    'Winning position in, winning result out. The conversion department is open.',
  ],
  blundered: [
    'The win slipped away. Maia is acting like that was the plan.',
    'That winning position deserved better. Run it back.',
    'Maia filed an appeal against your win. Somehow it worked.',
    'The advantage was in your hands. It has since left the building. 💀',
    'Maia kept asking questions. That last answer needed a little more calculation.',
    'The win was there. This time it got away.',
    'The conversion was loading. Then the position changed its mind.',
    'A winning position has escaped the conversion department. Investigation pending.',
  ],
  mated: [
    'Maia delivered checkmate. That escalated quickly. 💀',
    'Maia turned the tables and found mate. Time for a rematch.',
    'From winning to checkmated. The plot took an aggressive turn.',
    'Maia found the checkmate. Your king has filed a complaint.',
  ],
  timeout: [
    'The clock got there first. Maia survives.',
    'Maia never resigns. The clock made the decision.',
    'The win took too long to arrive. The clock closed reception.',
    'The clock has declared itself the winner of this round. ⏱️',
  ],
  held: [
    'Maia tried every trick. The draw stayed put.',
    'All that pressure, for half a point. Rough for Maia.',
    'Maia kept pressing. You kept the draw.',
    'The position looked suspicious, but you held the draw.',
    'Half a point secured. The defence department is thriving.',
    'Maia asked nicely for the win. You declined.',
    'The draw survived. Absolutely stubborn defence.',
    'Maia applied pressure. Your position refused to crack.',
  ],
  moveCap: [
    'You held the draw through the move limit. Maia is still trying to process it.',
    'The move limit arrived and the draw stayed intact. Defensive masterclass.',
    'Maia kept pressing. You held on all the way to the limit.',
    'So many moves, still a draw. Maia would like another appointment.',
  ],
  cracked: [
    'The draw slipped away. Maia spotted the chance. 💀',
    'Maia found a way through. The half point got away.',
    'The defence cracked this time. Run it back.',
    'That draw was hanging on. Maia finally found an opening.',
    'The half point has left the building. We can try again.',
    'Maia kept the pressure on, and the draw slipped away.',
    'The defence needed a different move. Maia was waiting.',
    'The draw was there. This round, Maia got the last word.',
  ],
};

/** Stable variety across positions without changing a reaction on re-render. */
export function reactionSeed(value: string | number): number {
  return Array.from(String(value)).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0);
}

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

/** Pick a prewritten reaction for the player's actual answer and verdict. */
export function judgeReaction(tone: CoachTone, wasSafe: boolean, correct: boolean, seed: number): { lead: string; detail: string } | null {
  if (tone !== 'funny') return null;
  const pool = correct
    ? (wasSafe ? safeOrBlunderReactions.correctSafe : safeOrBlunderReactions.correctBlunder)
    : (wasSafe ? safeOrBlunderReactions.wrongBlunder : safeOrBlunderReactions.wrongSafe);
  return pick(pool, seed);
}

const MATE_RUSH_AFTER: Record<string, readonly string[]> = {
  mated: [
    'Bro lost square privileges.', 'Lights out for the king.',
    'Zero legal exits. It’s wraps. ☠️', 'Checkmate. The king’s rental agreement has expired.',
    'The king has been evicted. No appeal accepted.', 'Checkmate delivered. The king ran out of options.',
    'The clock was watching. You got the mate anyway.', 'The king tried to stay on the board. Unsuccessful. 💀',
  ],
  capped: [
    'The king survived. The clock did the defending.', 'The clock won this round. Run it back.',
    'The king stalled until the flag. Extremely annoying tenant.',
    'Time ran out before the mate landed. The rematch is loading.',
    'The clock has filed a complaint. Next round.',
  ],
  drawn: [
    'The mate didn’t land. The board has called it a draw.',
    'The win slipped away. The king is still on the tenancy agreement.',
    'No mate this time. The board found a draw.',
    'The mate disappeared. The king survives another round. 💀',
  ],
  stalemate: [
    'No legal moves, no check, no mate. Bro found a loophole. 💀',
    'The king dodged mate on a technicality.',
    'No legal moves is not enough: the king needs to be in check.',
    'Stalemate. The king found the chess equivalent of a legal loophole.',
    'The king can’t move, but it isn’t in check. The board calls that a draw.',
  ],
};

/** A line under the Mate Rush round result, in the funny voice only. */
export function mateRushLine(tone: CoachTone, outcome: string, seed: number): string | null {
  const lines = MATE_RUSH_AFTER[outcome];
  return tone === 'funny' && lines ? pick(lines, seed) : null;
}

const DAILY_REACTIONS = {
  perfect: [
    'No scenic route today. Straight to business.', 'The position requested extra moves. You declined.',
    'Maia brought a defence. You brought the shortest route.', 'Fastest conversion. Maia never got a discount.',
    'The quickest win is on the board. The daily has been handled.', 'Zero detours. The conversion department is showing off.',
    'That was the shortest route. The pieces had places to be.', 'Perfect conversion. Maia’s resistance was noted and overruled.',
  ],
  converted: [
    'A few extra moves, but the win still made it home.', 'The win took the scenic route. It still arrived.',
    'Maia made you work for it. You clocked in.', 'The win reached its destination. The route was your business.',
    'Maia kept fighting. You brought the point home.', 'Converted. The position survived a little sightseeing.',
    'A win is a win. The move counter has opinions, but the point is yours.', 'Maia refused to resign. You handled it anyway.',
  ],
  missed: [
    'Maia survives another day. The rematch is tomorrow.', 'The win slipped away. Tomorrow’s position has been warned.',
    'Today’s win slipped away. We go again tomorrow.', 'Maia kept fighting and the win got away. New day, new chance.',
    'The daily had other plans. Tomorrow we run it back.', 'The point escaped today. Its replacement arrives tomorrow.',
    'The win slipped away this time. The next daily is already on the schedule.', 'That win slipped away. Consider tomorrow a fresh investigation.',
  ],
} as const;

export function dailyReaction(tone: CoachTone, outcome: keyof typeof DAILY_REACTIONS, seed: number): string | null {
  return tone === 'funny' ? pick(DAILY_REACTIONS[outcome], seed) : null;
}

/** Puzzle Rush reacts to the run result, without guessing why it ended. */
export function puzzleRushReaction(tone: CoachTone, cleared: boolean, score: number, seed: number): string | null {
  if (tone !== 'funny') return null;
  const lines = cleared ? [
    'Level cleared. The puzzle pile has been officially reduced.',
    'You cleared the level. The clock’s objections have been noted.',
    'Enough puzzles solved to move up. The next level is on notice.',
    'Level cleared. The endgames tried to queue up; you handled them.',
    'The puzzle pile got smaller. Your level got bigger. W.',
    'Clear secured. The timer was invited, but you made the decisions.',
  ] : score > 0 ? [
    'A few puzzles down. The rest can wait for the rematch.',
    'Points on the board. The puzzle pile remains under investigation.',
    'Some endgames got solved. The next run can finish the job.',
    'The puzzle queue survived, but you made a dent.',
    'Progress made. The next run gets a fresh board.',
    'The puzzles have been warned. Run it back.',
  ] : [
    'The puzzle pile survived this round. The rematch starts fresh.',
    'No solves this time. The next run is a clean slate.',
    'The puzzles are still waiting. Time for another run.',
    'The board won this round. We go again.',
  ];
  return pick(lines, seed);
}
