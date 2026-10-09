// Queen vs Rook Pawn: an a- or h-pawn on the second rank draws against a
// queen when the stronger king is far away, because the defending king hides
// in the corner and every quiet move is stalemate. Inside the winning zone
// (a4-e4 down to e1, and a little beyond, such as d5 but not e5), White forces
// the king out of the corner and can even let the pawn queen into mate. A pawn
// still on the third rank is simply taken.
//
// Follows a video lesson with a transcript, as supplied by the course author.
// Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'A rook pawn on the second rank draws if your king is far away; with your king close, force Black’s king out of the corner and let the pawn queen into mate.';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const queenRookPawnScenes = [
  {
    id: 'queen-rook-pawn-1',
    distinctnessNote: 'The corner shell: with White’s king on h8, Qb3+ Ka1 leaves Black stalemated on any quiet move, so White can only check (Qc3+ Kb1 Qb3+ Ka1): a draw.',
    startFen: '7K/8/8/8/8/Q7/p7/1k6 w - - 0 1',
    moves: ['a3b3', 'b1a1', 'b3c3', 'a1b1', 'c3b3', 'b1a1'],
    coachText: {
      1: paragraphs(
        'A new position: now Black has a rook pawn, an a-pawn, one step from queening.',
        'Rook pawns are a- and h-pawns, and the same ideas work for both.',
        'Queen and king normally beat a lone pawn, but a rook pawn often holds the draw.',
        'Your king is far away on h8.',
        'Start with a check.',
        'Play Qb3+.',
      ),
      3: paragraphs(
        'Black’s king did not go to c1, where you would take the pawn: it went into the corner.',
        'Usually a king blocking its own pawn gives you time to bring up your king.',
        'But here Black has no legal move, so any quiet move would be stalemate.',
        'Force the king out with a check.',
        'Play Qc3+.',
      ),
      5: paragraphs(
        'Black’s king stepped out to b1, but can simply return.',
        'Play Qb3+.',
      ),
    },
    visuals: {
      1: go('a3', 'b3', { squares: [{ square: 'a1', color: 'yellow' }], note: 'Yellow is a1, the corner Black’s king wants.' }),
      3: go('b3', 'c3'),
      5: go('c3', 'b3'),
    },
    completionText: paragraphs(
      'A draw.',
      'Black just shuttles between a1 and b1, and whenever the king is back on a1, you have no free move for your king.',
      'Your king was simply too far away to help.',
    ),
  },
  {
    id: 'queen-rook-pawn-2',
    distinctnessNote: 'The small box: with the king on e4, Qc3+ Kb1 Kd3! lets the pawn queen, and Qc2# follows because the king guards c2.',
    startFen: '8/8/8/8/4K3/1Q6/p7/k7 w - - 0 1',
    moves: ['b3c3', 'a1b1', 'e4d3', 'a2a1q', 'c3c2'],
    coachText: {
      1: paragraphs(
        'A new position: your king is on e4.',
        'This wins whenever your king is inside the box with corners a4, e4 and e1.',
        'This close, your king lets you allow the promotion and still mate.',
        'Start by checking Black’s king out of the corner.',
        'Play Qc3+.',
      ),
      3: paragraphs(
        'Black’s king had to go to b1.',
        'Now bring your king closer.',
        'This lets the pawn queen, but nothing can stop your mate on c2.',
        'Play Kd3.',
      ),
      5: paragraphs(
        'Black made a queen, but your king guards c2.',
        'Play Qc2#.',
      ),
    },
    visuals: {
      1: go('b3', 'c3'),
      3: go('e4', 'd3', { squares: [{ square: 'c2', color: 'red' }], note: 'Red is c2, your mating square.' }),
      5: go('c3', 'c2'),
    },
    completionText: paragraphs(
      'Checkmate.',
      'With your king close enough, the promotion just walks into mate.',
    ),
  },
  {
    id: 'queen-rook-pawn-3',
    practiceEligible: true,
    distinctnessNote: 'A bigger zone: from d5, checks drive Black’s king back to the first rank, Kc4 and Kb3 follow, and even after a1=Q the new queen is dominated; Qd1# after ...Qe5. From e5 it would be a draw.',
    startFen: '8/8/8/3K4/8/1Q6/p7/k7 w - - 0 1',
    moves: ['b3c3', 'a1b1', 'c3e1', 'b1b2', 'e1d2', 'b2b1', 'd5c4', 'a2a1q', 'c4b3', 'a1e5', 'd2d1'],
    coachText: {
      1: paragraphs(
        'A new position: your king is on d5, a little further away.',
        'From anywhere in this larger box the next idea still wins; from e5 it does not, and Black draws.',
        'With your king further away, you need another method.',
        'First check the king out of the corner.',
        'Play Qc3+.',
      ),
      3: paragraphs(
        'Black’s only move was to b1.',
        'Check from e1 next.',
        'Play Qe1+.',
      ),
      5: paragraphs(
        'Black’s king stepped up to b2.',
        'Check it back down to the first rank.',
        'Play Qd2+.',
      ),
      7: paragraphs(
        'Black’s king is back on the first rank.',
        'Now bring your king closer.',
        'Play Kc4.',
      ),
      9: paragraphs(
        'Black now has a queen, and the danger seems over.',
        'Keep bringing your king: now several mates are threatened.',
        'From b3, your king leaves the new queen stuck on a1 with no useful checks.',
        'Play Kb3.',
      ),
      11: paragraphs(
        'Any queen move allows a mate.',
        'Here it went to e5.',
        'Play Qd1#.',
      ),
    },
    visuals: {
      1: go('b3', 'c3'),
      3: go('c3', 'e1'),
      5: go('e1', 'd2'),
      7: go('d5', 'c4'),
      9: go('c4', 'b3'),
      11: go('d2', 'd1'),
    },
    completionText: paragraphs(
      'Checkmate.',
      'Your king was close enough, inside the larger box, so it was a win.',
      'With the pawn on the second rank and your king far away, these endings are a draw.',
    ),
  },
  {
    id: 'queen-rook-pawn-4',
    distinctnessNote: 'With the pawn still on a3, the corner shell has not formed: Qb4 Ka1 Qxa3+ wins the pawn without the king.',
    startFen: '1Q5K/8/8/8/8/p7/k7/8 w - - 0 1',
    moves: ['b8b4', 'a2a1', 'b4a3'],
    coachText: {
      1: paragraphs(
        'A new position: the pawn is still on the third rank.',
        'Your king is not needed here.',
        'Just attack the pawn.',
        'Play Qb4.',
      ),
      3: paragraphs(
        'Black’s king had only one move, into the corner.',
        'Take the pawn, with check.',
        'Play Qxa3+.',
      ),
    },
    visuals: {
      1: go('b8', 'b4'),
      3: go('b4', 'a3'),
    },
    completionText: paragraphs(
      'You win: a queen against a bare king.',
      'So a rook pawn can hold the draw against a queen, unless the queen’s king is near enough.',
      'When you are the one with the pawn, keep fighting: plenty of players with the queen do not know this technique.',
    ),
  },
].map((scene, index, all) => ({
  name: 'Queen Against an a- or h-Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'queen-rook-pawn-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
