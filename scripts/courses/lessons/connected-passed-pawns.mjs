// Connected Passed Pawns: move the pawn that keeps the pair together. The
// rear pawn catches up first; the front pawn advances only when the other
// pawn will protect its new square.
//
// Anchor: Black Kh4, g5, h3 against White Kh1 (Cherniaiev–Kramnik, online
// blitz 2024). ...h2 pushes the front pawn onto an unprotected square and
// draws; ...g4 brings the rear pawn up and wins. Changed variable: the
// g-pawn one rank further up. Real game: Janata–Smyslov, Lugano Olympiad
// 1968, where the pair leapfrogs b4, c3, b3, c2+. Every claim is checked by
// scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Move the pawn that keeps the pair together: the rear pawn catches up, and the front pawn advances only onto a protected square.';
const ANCHOR = '8/8/8/6p1/7k/7p/8/7K b - - 3 69';

export const connectedPassedPawnScenes = [
  {
    id: 'connected-pawns-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: pushing the front pawn to h2 leaves it unprotected, White’s king takes it, and the win is gone.',
    startFen: ANCHOR,
    moves: ['h3h2', 'h1h2'],
    coachText: {
      1: paragraphs('Welcome to Connected Passed Pawns.', 'Two pawns on neighbouring files can protect each other, but only if they stay together.', 'You are Black. Your front pawn is on h3, and the rear pawn is on g5.', 'The natural move is to push the front pawn closer to queening. Test it.', 'Play h2.'),
    },
    visuals: {
      1: { arrows: [{ from: 'h3', to: 'h2', color: 'green' }], squares: [{ square: 'g5', color: 'yellow' }, { square: 'h2', color: 'red' }], note: 'Yellow is the rear pawn, too far back to help. Red is h2, which nothing of yours protects.' },
    },
    completionText: paragraphs('White took the pawn, and it is a draw.', 'Your g-pawn was too far back to protect h2.', 'The front pawn ran away from its partner and was lost.'),
  },
  {
    id: 'connected-pawns-2',
    distinctnessNote: 'The fix: the rear pawn catches up with g4 and g3; then the g-pawn leads with h3 guarding it, and the king escorts it home.',
    startFen: ANCHOR,
    moves: ['g5g4', 'h1g1', 'g4g3', 'g1h1', 'g3g2', 'h1h2', 'h4g4', 'h2g1', 'g4f3', 'g1h2', 'f3f2', 'h2h3', 'g2g1q'],
    coachText: {
      1: paragraphs('Same position.', 'Before the front pawn moves again, bring the rear pawn up to join it.', 'Play g4.'),
      3: paragraphs('Keep closing the gap.', 'On g3, your g-pawn will stand right beside the h-pawn.', 'Play g3.'),
      5: paragraphs('Now the pawns stand side by side.', 'Push the g-pawn: on g2 it is protected by the h3 pawn.', 'Play g2+.'),
      7: paragraphs('White’s king is stuck near your pawns, but it can still attack them.', 'Bring your king to help.', 'Play Kg4.'),
      9: paragraphs('Protect the g2 pawn with your king.', 'Play Kf3.'),
      11: paragraphs('Your king now covers the promotion square.', 'Play Kf2.'),
      13: paragraphs('White took the h-pawn, but your g-pawn is free.', 'Play g1=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'g5', to: 'g4', color: 'green' }], squares: [{ square: 'h3', color: 'blue' }], note: 'Blue is the front pawn, waiting for its partner.' },
      3: { arrows: [{ from: 'g4', to: 'g3', color: 'green' }], squares: [{ square: 'h3', color: 'blue' }], note: 'Blue is the front pawn. The rear pawn joins it.' },
      5: { arrows: [{ from: 'g3', to: 'g2', color: 'green' }, { from: 'h3', to: 'g2', color: 'blue' }], note: 'Blue shows the h3 pawn protecting g2.' },
      7: { arrows: [{ from: 'h4', to: 'g4', color: 'green' }], squares: [{ square: 'g2', color: 'yellow' }], note: 'Yellow is the pawn your king will support.' },
      9: { arrows: [{ from: 'g4', to: 'f3', color: 'green' }, { from: 'f3', to: 'g2', color: 'blue' }], note: 'Blue shows your king protecting g2.' },
      11: { arrows: [{ from: 'f3', to: 'f2', color: 'green' }], squares: [{ square: 'g1', color: 'blue' }], note: 'Blue is the promotion square your king covers.' },
      13: { arrows: [{ from: 'g2', to: 'g1', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        h3h2: { text: paragraphs('You tested this already.', 'The front pawn is unprotected on h2, and White’s king takes it.'), reply: 'h1h2' },
      },
    },
    completionText: paragraphs('You win.', 'Kramnik won the game the same way, starting with g4 and g3.', 'The rear pawn caught up first. Then the front pawn moved only onto squares its partner protected.', 'Before you push, ask: which pawn is behind, and will the pawn I move still be protected?'),
  },
  {
    id: 'connected-pawns-3',
    practiceEligible: true,
    distinctnessNote: 'One variable changed: the g-pawn starts on g4. It is still the rear pawn, so it moves first; h2 still only draws.',
    startFen: '8/8/8/8/6pk/7p/8/7K b - - 0 1',
    moves: ['g4g3', 'h1g1', 'g3g2', 'g1h2', 'h4g4', 'h2g1', 'g4f3', 'g1h2', 'f3f2', 'h2h3', 'g2g1q'],
    coachText: {
      1: paragraphs('One thing changed: your g-pawn starts on g4, one rank further up.', 'Which pawn is behind? Still the g-pawn.', 'Pushing h2 would still leave the front pawn unprotected.', 'Bring the rear pawn up beside it.', 'Play g3.'),
      3: paragraphs('The pawns stand side by side.', 'On g2 the g-pawn is protected by the h3 pawn.', 'Play g2.'),
      5: paragraphs('Bring your king to help.', 'Play Kg4.'),
      7: paragraphs('Protect the g2 pawn with your king.', 'Play Kf3.'),
      9: paragraphs('Your king now covers the promotion square.', 'Play Kf2.'),
      11: paragraphs('White took the h-pawn, but your g-pawn is free.', 'Play g1=Q.'),
    },
    visuals: {
      1: { arrows: [{ from: 'g4', to: 'g3', color: 'green' }], squares: [{ square: 'h3', color: 'blue' }, { square: 'h2', color: 'red' }], note: 'Blue is the front pawn. Red is h2, which would be unprotected.' },
      3: { arrows: [{ from: 'g3', to: 'g2', color: 'green' }, { from: 'h3', to: 'g2', color: 'blue' }], note: 'Blue shows the h3 pawn protecting g2.' },
      5: { arrows: [{ from: 'h4', to: 'g4', color: 'green' }], squares: [{ square: 'g2', color: 'yellow' }], note: 'Yellow is the pawn your king will support.' },
      7: { arrows: [{ from: 'g4', to: 'f3', color: 'green' }, { from: 'f3', to: 'g2', color: 'blue' }], note: 'Blue shows your king protecting g2.' },
      9: { arrows: [{ from: 'f3', to: 'f2', color: 'green' }], squares: [{ square: 'g1', color: 'blue' }], note: 'Blue is the promotion square your king covers.' },
      11: { arrows: [{ from: 'g2', to: 'g1', color: 'green' }], note: 'Green promotes the pawn.' },
    },
    refutations: {
      1: {
        h3h2: { text: paragraphs('The front pawn is unprotected on h2, and White’s king takes it.', 'Bring the rear pawn up first.'), reply: 'h1h2' },
      },
    },
    completionText: paragraphs('You win.', 'Same rule, fewer moves: the rear pawn caught up, then the front pawn advanced under protection.'),
  },
  {
    id: 'connected-pawns-4',
    practiceEligible: true,
    distinctnessNote: 'Real game: Janata–Smyslov, Lugano Olympiad 1968. The b- and c-pawns leapfrog: b4, c3, b3, c2+, each pawn moving only onto a protected square.',
    startFen: '8/8/4k3/1pp5/2p1PP2/8/3K4/8 b - - 1 39',
    moves: ['b5b4', 'd2c2', 'c4c3', 'c2c1', 'b4b3', 'c1b1', 'c3c2', 'b1c1'],
    coachText: {
      1: paragraphs('A real game: Janata against Smyslov, Lugano Olympiad 1968. You are Black.', 'Your connected pair is the b5 and c4 pawns. The front pawn is c4.', 'Pushing it with check looks forcing, but on c3 nothing protects it, and White’s king takes it.', 'Bring the rear pawn up instead.', 'Play b4.'),
      3: paragraphs('Now it is the front pawn’s turn.', 'On c3 it is protected by the b4 pawn.', 'Play c3.'),
      5: paragraphs('The b-pawn is behind again.', 'Pushing c2 now would leave that pawn unprotected, and White’s king would take it.', 'Bring the b-pawn up first.', 'Play b3.'),
      7: paragraphs('The front pawn can advance again: on c2 it is protected by b3.', 'Play c2+.'),
    },
    visuals: {
      1: { arrows: [{ from: 'b5', to: 'b4', color: 'green' }], squares: [{ square: 'c4', color: 'blue' }, { square: 'c3', color: 'red' }], note: 'Blue is the front pawn. Red is c3, unprotected until b4 arrives.' },
      3: { arrows: [{ from: 'c4', to: 'c3', color: 'green' }, { from: 'b4', to: 'c3', color: 'blue' }], note: 'Blue shows the b4 pawn protecting c3.' },
      5: { arrows: [{ from: 'b4', to: 'b3', color: 'green' }], squares: [{ square: 'c2', color: 'red' }], note: 'Red is c2, unprotected until b3 arrives.' },
      7: { arrows: [{ from: 'c3', to: 'c2', color: 'green' }, { from: 'b3', to: 'c2', color: 'blue' }], note: 'Blue shows the b3 pawn protecting c2.' },
    },
    refutations: {
      1: {
        c4c3: { text: paragraphs('The front pawn is unprotected on c3, and White’s king takes it.', 'That throws the win away. Bring the rear pawn up first.'), reply: 'd2c3' },
      },
      5: {
        c3c2: { text: paragraphs('The front pawn is unprotected on c2, and White’s king takes it.', 'Bring the b-pawn up first.'), reply: 'c1c2' },
      },
    },
    completionText: paragraphs('Smyslov played b4 and c3, and White resigned.', 'The pawns took turns: the rear pawn caught up, then the front pawn stepped onto a protected square.', 'White’s king cannot take either pawn, and Black wins.'),
  },
].map((scene, index, all) => ({
  name: 'Connected Passed Pawns',
  techniqueSummary: SUMMARY,
  learnerSide: 'black',
  sequenceId: 'connected-pawns-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
