// Queen vs Pawn: stopping a pawn on the second rank with the queen. If the
// defending king does not control the queening square, put the queen in front
// of the pawn and bring the king. If it does, ask one question every move: is
// the pawn threatening to queen? No: bring the king closer. Yes: check, attack
// the pawn, or pin it.
//
// Follows a video lesson with a transcript, as supplied by the course author.
// The first example is finished with the pawn capture from the tablebase.
// Every claim is checked by scripts/courses/lib/verifyLesson.mjs.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Every move, ask whether the pawn threatens to queen: if not, bring your king closer; if it does, check, attack the pawn, or pin it.';
const go = (from, to, extra = {}) => ({ arrows: [{ from, to, color: 'green' }], ...extra });

export const queenPawnScenes = [
  {
    id: 'queen-pawn-1',
    distinctnessNote: 'Black’s king does not control d1: Qa4 covers d1 and c2, Qd1 puts the queen in front of the pawn, and White’s king walks in to win it.',
    startFen: 'Q7/8/8/6K1/8/2k5/3p4/8 w - - 0 1',
    moves: ['a8a4', 'c3b2', 'a4d1', 'b2c3', 'g5f4', 'c3d3', 'f4f3', 'd3c3', 'f3e3', 'c3b2', 'd1d2'],
    coachText: {
      1: paragraphs(
        'Welcome to Queen vs Pawn Endgames.',
        'Black’s pawn is one step from queening: if it were Black’s move, it would promote, and the game would be level.',
        'A pawn this far advanced is dangerous, even against a queen.',
        'The best way to deal with it is to put your queen right in front of it.',
        'From a4, your queen controls d1, the queening square, and the whole diagonal, so Black’s king cannot use c2.',
        'Play Qa4.',
      ),
      3: paragraphs(
        'Black’s king stepped to b2.',
        'Now put the queen directly in front of the pawn.',
        'Play Qd1.',
      ),
      5: paragraphs(
        'Your queen is in front of the pawn: Black’s king can never attack it there, and the pawn cannot promote.',
        'Black’s king went back to defend the pawn.',
        'The queen alone is not enough to win it, so bring in your king.',
        'Play Kf4.',
      ),
      7: paragraphs(
        'Black’s king has to stay close to defend the pawn.',
        'Bring your king even closer.',
        'Play Kf3.',
      ),
      9: paragraphs(
        'Black’s king is still guarding the pawn.',
        'Now attack the pawn with your king.',
        'Play Ke3.',
      ),
      11: paragraphs(
        'Black’s king could not keep the pawn.',
        'Scoop it up, with check.',
        'Play Qxd2+.',
      ),
    },
    visuals: {
      1: go('a8', 'a4', { squares: [{ square: 'd1', color: 'blue' }, { square: 'c2', color: 'blue' }], note: 'Blue shows d1 and c2, which your queen will control.' }),
      3: go('a4', 'd1'),
      5: go('g5', 'f4'),
      7: go('f4', 'f3'),
      9: go('f3', 'e3'),
      11: go('d1', 'd2'),
    },
    completionText: paragraphs(
      'You win: a queen and king against a bare king is a simple mate.',
      'Once your queen gets in front of the pawn, the rest is easy: bring the king and take the pawn.',
    ),
  },
  {
    id: 'queen-pawn-2',
    practiceEligible: true,
    distinctnessNote: 'Black’s king controls d1, so White uses the every-move rule: checks, attacks from behind and a pin whenever the pawn threatens to queen, king moves whenever it does not, ending Qxd2+ and Qf2#.',
    startFen: 'Q7/8/8/6K1/8/8/3pk3/8 w - - 0 1',
    moves: ['a8e4', 'e2f2', 'e4d3', 'f2e1', 'd3e3', 'e1d1', 'g5f4', 'd1c2', 'e3e2', 'c2c1', 'e2c4', 'c1b2', 'c4d3', 'b2c1', 'd3c3', 'c1d1', 'f4e3', 'd1e1', 'c3d2', 'e1f1', 'd2f2'],
    coachText: {
      1: paragraphs(
        'A new position: Black’s king is on e2 and controls d1, so your queen cannot get in front of the pawn.',
        'Unlike before, going to a4 would just let the pawn promote.',
        'Instead, ask one question every move: is the pawn threatening to queen?',
        'If not, bring your king closer.',
        'If it is, use a forcing move: checking the king, attacking the pawn when it is undefended, or pinning it.',
        'Here it is threatening, so check.',
        'Play Qe4+.',
      ),
      3: paragraphs(
        'Black could not promote while in check.',
        'Its king did not go to d1, which would block its own pawn, so it went to f2.',
        'Now the king and pawn are separated, so attack the pawn from right behind it.',
        'Play Qd3.',
      ),
      5: paragraphs(
        'Black had no other choice than to bring the king back to defend the pawn.',
        'Now the pawn threatens to queen again, and there is a very annoying check.',
        'It checks the king and attacks the pawn at the same time.',
        'Play Qe3+.',
      ),
      7: paragraphs(
        'Black’s king could not go to f1, because you would take the pawn, so it had to step in front of it.',
        'The pawn is no longer threatening to queen.',
        'So bring your king closer.',
        'Play Kf4.',
      ),
      9: paragraphs(
        'Black had two choices, c1 or c2.',
        'On c1 the pawn would have stayed pinned, so the king went to c2, and the pawn threatens to queen again.',
        'You have seen a check; this time, pin the pawn.',
        'Play Qe2.',
      ),
      11: paragraphs(
        'Black’s king stepped to c1, and the pawn threatens to queen once more.',
        'This backwards queen move is very hard for Black to deal with.',
        'Play Qc4+.',
      ),
      13: paragraphs(
        'Black’s king did not want d1, where it blocks the pawn, so it went to b2.',
        'King and pawn are separated again: attack the pawn from right behind it.',
        'Play Qd3.',
      ),
      15: paragraphs(
        'Black had to bring the king back to c1 to defend the pawn.',
        'Check again: Black’s king cannot go to b1, because you would take the pawn.',
        'Play Qc3+.',
      ),
      17: paragraphs(
        'Black’s king is forced in front of the pawn again, so there is no threat.',
        'Bring your king closer.',
        'Play Ke3.',
      ),
      19: paragraphs(
        'Black’s only move was to e1.',
        'You are two moves from mate: first take the pawn, with check.',
        'Play Qxd2+.',
      ),
      21: paragraphs(
        'Play Qf2#.',
      ),
    },
    visuals: {
      1: go('a8', 'e4', { squares: [{ square: 'd1', color: 'yellow' }], note: 'Yellow is d1, which Black’s king controls.' }),
      3: go('e4', 'd3'),
      5: go('d3', 'e3'),
      7: go('g5', 'f4'),
      9: go('e3', 'e2'),
      11: go('e2', 'c4'),
      13: go('c4', 'd3'),
      15: go('d3', 'c3', { squares: [{ square: 'b1', color: 'yellow' }], note: 'Yellow is b1: if Black’s king goes there, the pawn falls.' }),
      17: go('f4', 'e3'),
      19: go('c3', 'd2'),
      21: go('d2', 'f2'),
    },
    completionText: paragraphs(
      'Checkmate.',
      'Ask one question every move: is the pawn threatening to queen?',
      'If not, bring your king closer.',
      'If it is, check the king, attack the pawn, or pin it.',
      'If your king starts further away, it just takes longer: the pattern stays the same.',
    ),
  },
].map((scene, index, all) => ({
  name: 'Queen vs Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'queen-pawn-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
