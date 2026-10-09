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
        'You have just seen how queen and king beat a pawn, but against a rook pawn this often ends in a draw.',
        'Your king is far away on h8.',
        'Start with a check.',
        'Play Qb3+.',
      ),
      3: paragraphs(
        'Black’s king did not go to c1, where you would take the pawn: it went into the corner.',
        'Normally, when the king stands in front of its pawn, that is your moment to bring your king closer.',
        'But here Black has no legal move, so any quiet move would be stalemate.',
        'Force the king out with a check.',
        'Play Qc3+.',
      ),
      5: paragraphs(
        'Black’s king came out to b1, but it is happy to go straight back.',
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
      'This was easily drawn because your king was too far away.',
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
        'If your king is anywhere inside the small box from a4 to e4 and down to e1, this wins.',
        'With your king this close, you can even let the pawn promote and then mate.',
        'First get Black’s king out of the stalemate.',
        'Play Qc3+.',
      ),
      3: paragraphs(
        'Black’s king had to go to b1.',
        'Now bring your king closer.',
        'You are allowing the pawn to queen, but mate on c2 is unstoppable.',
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
        'Anywhere in this bigger box, the idea you are about to see still wins, but not from e5: there, Black draws.',
        'Because your king is further away, use a different method.',
        'First let the king out of the stalemate.',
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
        'Black made a queen, and it looks as if the defence has survived.',
        'But bring your king even closer: you threaten several mates.',
        'From b3, your king leaves the new queen stuck on a1 with no useful checks.',
        'Play Kb3.',
      ),
      11: paragraphs(
        'Wherever Black’s queen goes, there is mate.',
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
      'Because your king was in the bigger box, you won.',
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
        'A new position: the pawn has not reached the second rank yet.',
        'Here you do not even need your king.',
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
      'You now know how to draw with a rook pawn against a queen, and how to win when your king is close enough.',
      'If you are ever the side with the pawn, do not despair: play it out to the end and make your opponent prove they know how to win.',
    ),
  },
].map((scene, index, all) => ({
  name: 'Queen vs Rook Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'queen-rook-pawn-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
