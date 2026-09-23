/** Ensure a course never ships two identical player-facing titles. */
export function uniqueLevelNamesFor(courseId, lines, levelNameFor) {
  const baseNames = lines.map((line, index) => levelNameFor(courseId, line, index));
  const seen = new Map();
  return baseNames.map((name) => {
    const title = name.replace(/^Level \d+ — /, '');
    const occurrence = (seen.get(title) ?? 0) + 1;
    seen.set(title, occurrence);
    return occurrence > 1 ? `${name} — Part ${occurrence}` : name;
  });
}

const COURSE_OPENERS = {
  'bishop-knight-mate': 'You have the pieces to force mate, but they only work when your king, bishop, and knight build the net together.',
  'bishop-vs-knight': 'This ending is a test of reach against control: the bishop and knight want very different kinds of position.',
  'bishop-vs-pawns': 'First read the pawn race and the bishop’s colour complex; one well-timed diagonal decides whether the pawn survives.',
  breakthrough: 'The pawns are locked, so progress comes from giving one pawn up to clear a route for the other.',
  'cutting-off-the-king': 'Before pushing the pawn, use the rook as a barrier and keep the defending king away from the action.',
  'knight-vs-pawns': 'The knight must catch the pawn by controlling its route rather than chasing directly behind it.',
  'lucena-position': 'This is a Lucena conversion: your pawn is close, your king needs shelter, and the rook must build the bridge.',
  'minor-piece-pawn-vs-minor': 'The key question is whether the defending minor piece can blockade the pawn or be driven away.',
  'opposite-bishops': 'Opposite-coloured bishops make square control everything; decide whether this is a fortress or a breakthrough.',
  'opposition-key-squares': 'This is a pure opposition test: the kings decide which key squares your pawn can reach safely.',
  outflanking: 'The direct route is blocked, so your king must go around the defender without losing control of the pawn.',
  'philidor-position': 'Set up the Philidor defence before the pawn advances: activity and checking distance are your drawing tools.',
  'queen-pawn-vs-queen': 'Queen endings turn on checks and king safety, so improve your queen before committing the pawn.',
  'queen-vs-pawn-7th': 'The pawn is one step from promotion, but repeated checks can force its king onto the wrong square.',
  'queen-vs-rook': 'The rook is resilient while it stays close to its king; your queen and king must separate them methodically.',
  'rook-behind-the-passed-pawn': 'The rook belongs behind the passed pawn, where every advance makes it stronger instead of blocking it.',
  'rook-pawn-exception': 'Rook pawns change the usual king-and-pawn rules because there is no room to outflank beyond the board edge.',
  'rook-vs-bishop': 'The bishop wants a safe corner and a compact defence; the rook must stretch that setup until it breaks.',
  'rook-vs-knight': 'The knight survives through coordination with its king, so the rook’s job is to cut that connection.',
  'short-side-defense': 'The defending rook needs checking distance on the short side before the attacking king can find shelter.',
  'square-of-the-pawn': 'Picture the pawn’s square first: if the king can enter it in time, the pawn can be caught.',
  'stalemate-perpetual': 'You are under heavy pressure, but forcing checks or a stalemate net can save the position.',
  'trade-or-dont-trade': 'Do not trade rooks automatically; first decide whether the resulting pawn ending is actually favourable.',
  triangulation: 'Both kings want the same critical squares, so losing a tempo is the only way to hand over the move.',
  'vancura-position': 'The pawn is advanced, but side checks and an active rook can hold the Vancura defence.',
  'wrong-bishop': 'The rook pawn and bishop colour decide the result before calculation: the corner square is the whole story.',
};

export function openingCoachText(courseId, line) {
  const first = line.mainLine.find((step) => step.mover === 'white');
  if (!first) return null;
  const opener = COURSE_OPENERS[courseId] ?? `Take a moment to read the position before choosing a move.`;
  const task = line.expectedResult === 'win'
    ? 'You can win this one, but only by starting with the right plan.'
    : 'Your task is to hold the draw by setting up the right defence immediately.';
  return `${opener} ${task}\n\nPlay ${first.moveSan}.`;
}

/** Reduce only the genuinely long bubbles to one useful sentence plus the move. */
export function conciseCoachText(text, moveSan, maxLength = 180) {
  const clean = text.trim();
  if (clean.length <= maxLength) return clean;

  const body = clean.replace(/\s*Play\s+[^.]+\.\s*$/i, '').trim();
  const sentences = (body.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .filter((sentence) => !/^(alright|yes|no)[,!]?\s*$/i.test(sentence));

  const guidance = [...sentences].reverse().find((sentence) => sentence.length <= 120) ?? '';
  return guidance ? `${guidance}\n\nPlay ${moveSan}.` : `Play ${moveSan}.`;
}
