const quips = {
  'rook-passive': [
    'Your rook is on customer support: answering every pawn emergency. 💀',
    'Keep the rook active; a rook parked in the corner is basically decorative.',
    'The pawn wants a promotion. Your rook has denied the request.',
    'One file at a time. The rook is taking the scenic route with a purpose.',
    'The king can chase the pawn; the rook has the actual paperwork.',
    'Black’s passer is trying to escape and your rook is the border agent.',
    'No panic-pushing. The rook has this under control. Mostly.',
  ],
  'rook-lucena': [
    'Time to build the bridge. This rook-endgame has a construction budget of exactly one rook. 💀',
    'The king is crossing; the rook is doing traffic control.',
    'Keep the bridge between the rook and the king. Structural integrity matters.',
    'The pawn is waiting for its bridge permit. Keep the plan moving.',
    'That rook move is load-bearing. Please do not remove it.',
    'Black’s king is outside the bridge, looking deeply inconvenienced.',
    'The rook has become a one-piece civil engineering department.',
  ],
  'rook-philidor': [
    'Third-rank defense: the rook has put up a very long “do not enter” sign. 💀',
    'Check from the side and make the king walk back. No free progress today.',
    'The rook is guarding the rank like it pays rent there.',
    'Keep the checking distance; do not let the king cancel the subscription.',
    'The pawn can advance, but the rook has a reply ready. Customer support remains open.',
    'The king wants in; the rook says “ticket number, please.”',
    'Stay on the third rank and keep the promotion dreams on hold.',
  ],
  'rook-seventh': [
    'A rook on the seventh is a menace with a key to every pawn’s apartment. 💀',
    'The rook has entered the seventh rank and immediately started collecting rent.',
    'Cut the king off, then let the rook bother the pawns. Team roles are clear.',
    'That pawn thought it was safe. The rook has reviewed the paperwork.',
    'Keep the rook active; passive rook behavior is not allowed in this lesson.',
    'The king is boxed out while the rook raids the pantry.',
    'One rank from the back, maximum emotional damage.',
  ],
};

const categoryFor = (id) => {
  if (id.startsWith('rook-passive-')) return 'rook-passive';
  if (id.startsWith('rook-lucena-')) return 'rook-lucena';
  if (id.startsWith('rook-philidor-')) return 'rook-philidor';
  return 'rook-seventh';
};

export function applyFunnyRookCopy(scenes) {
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
