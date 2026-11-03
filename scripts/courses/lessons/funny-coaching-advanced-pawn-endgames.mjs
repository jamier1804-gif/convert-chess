const quips = {
  'pawn-draws': [
    'An extra pawn is not a win if the king cannot help. This pawn is currently an unpaid intern. 💀',
    'The draw is holding. The pawn-count spreadsheet is not the whole story.',
    'No forced breakthrough, no promotion. The pawn is stuck in the tutorial zone.',
    'Keep the defensive setup; the opponent is trying to make one pawn do a whole army’s job.',
  ],
  outflank: [
    'Outflanking: your king takes the scenic route while theirs loses right of way. 💀',
    'Same kings, new angle. The opponent’s king has been out-positioned.',
    'Keep the opposition in mind; the king walk is not cardio for cardio’s sake.',
    'One square around the side and suddenly the king has main-character access.',
  ],
  triangulation: [
    'Same position, different turn. The king just walked around the block to make Black move. 💀',
    'Triangulation: three king moves to return home with the move order changed. Chess is weird like that.',
    'The king took the scenic loop; the opponent got stuck holding the move.',
    'No progress on the board, massive progress in whose turn it is.',
  ],
  'king-sixth': [
    'King on the sixth: the promotion square now has security. 💀',
    'Get the king in front of the pawn. The pawn’s solo career was not working.',
    'One square closer and the passer has a bodyguard with a crown.',
    'The king is doing the escort mission; the pawn just has to keep walking.',
  ],
  'corresponding-squares': [
    'Corresponding squares: every king step gets an annoying little reply. 💀',
    'These squares are linked like matching outfits. Move one king; the other has a response.',
    'The kings are playing chess inside the chess game. Your move has a receipt.',
    'Find the matching square or the opponent’s king gets the better deal.',
  ],
  shoulder: [
    'The king just got shoulder-checked off its favourite square. 💀',
    'Use your king as a moving wall. Personal space is no longer available.',
    'Shouldering is legal; the opponent’s king has been gently redirected.',
    'Take away the route with your king and make theirs file a complaint.',
  ],
  connected: [
    'Two connected passers: the king can only queue in one lane at a time. 💀',
    'Keep the pawns linked. If one gets stopped, its coworker keeps the project alive.',
    'The enemy king has two fires and only one bucket.',
    'Connected passers are a group project where both members actually contribute.',
  ],
  outside: [
    'The outside passer is a decoy with an excellent work ethic. 💀',
    'Send the king to one wing, then let the pawn on the other wing escape.',
    'The king cannot be in two places at once. This is its tragic weakness.',
    'One pawn distracts; the other starts its promotion speedrun.',
  ],
  'rook-pawn-draws': [
    'The rook pawn is almost queening and has corner privilege. 💀',
    'Watch for stalemate: the pawn can lose and still save the draw.',
    'A knight promotion may be the only move that keeps the plot alive.',
    'Corner pawns are tiny drama machines. Check every escape square.',
  ],
  reti: [
    'The king is taking a diagonal shortcut like it knows the pawn’s destination. 💀',
    'The pawn runs straight; the king cuts across. Geometry just got disrespectful.',
    'Do not chase the pawn’s current square. Intercept where it is going.',
    'The king’s diagonal commute is shorter than the pawn’s straight-line sprint.',
  ],
};

const categoryFor = (id) => {
  if (id.startsWith('pawn-draws-')) return 'pawn-draws';
  if (id.startsWith('outflank-')) return 'outflank';
  if (id.startsWith('triangulation-')) return 'triangulation';
  if (id.startsWith('king-sixth-')) return 'king-sixth';
  if (id.startsWith('corresponding-squares-')) return 'corresponding-squares';
  if (id.startsWith('shoulder-')) return 'shoulder';
  if (id.startsWith('connected-pawns-')) return 'connected';
  if (id.startsWith('outside-passer-')) return 'outside';
  if (id.startsWith('rook-pawn-draws-')) return 'rook-pawn-draws';
  if (id.startsWith('reti-')) return 'reti';
  throw new Error(`No Funny coaching category for ${id}`);
};

export function applyFunnyAdvancedPawnCopy(scenes) {
  for (const scene of scenes) {
    const pool = quips[categoryFor(scene.id)];
    const keys = Object.keys(scene.coachText || {}).sort((a, b) => Number(a) - Number(b));
    const sceneNumber = Number(scene.id.match(/\d+$/)?.[0] || 0);
    scene.funnyCoachText = Object.fromEntries(keys.map((key, index) => [
      key,
      `${scene.coachText[key]}\n\n${pool[(index + Number(key) + sceneNumber) % pool.length]}`,
    ]));
    if (scene.completionText) {
      scene.funnyCompletionText = `${scene.completionText}\n\n${pool[(keys.length + sceneNumber) % pool.length]}`;
    }
  }
  return scenes;
}
