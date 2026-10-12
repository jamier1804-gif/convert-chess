// Lesson Challenges for Pawn Endgame Fundamentals. Authored ideas only:
// build-lesson-challenges.mjs computes every verdict, accepted move and
// result from the tablebase and fails if anything below is false.
//
// Each drill uses one arcade mode's mechanics (kind = its GameKey):
//   safe-or-blunder — call the proposed move; punish a blunder
//   convert-it      — win a won position against a perfect defender
//   hold-the-draw   — survive in a drawn position against a tricky attacker
//
//   expect   — the author's intended verdict / result. The build derives the
//              real one and refuses to continue if they differ.
//   concept  — which lesson rule the drill must be decided by (see
//              lib/concepts.mjs); checked against the tablebase move by move.
//   claims   — every move the copy names: `line` is played from the drill's
//              position and must leave `result` for `side`. No hand-typed FENs.

export default {
  courseId: 'pawn-endgame-fundamentals',
  challenges: [
    {
      lessonId: 'rule-of-the-square-box',
      title: 'Rule of the Square',
      intro: 'Three drills on the square.\nPicture it before every move.',
      items: [
        {
          id: 'too-slow',
          kind: 'safe-or-blunder',
          concept: 'square',
          fen: '8/8/8/8/7k/8/1P6/7K w - - 0 1',
          proposedMove: 'b2b3',
          expect: 'blunder',
          refutationSolution: 'h4g5',
          prompt: 'White plays b3.\nSafe or blunder?',
          explanation: 'b3 wastes the pawn’s two-square first move.\nThe pawn still needs five moves, so Black’s king steps into the square and catches it.\nb4 was the move that wins.',
          failText: 'Build the square from b3.\nThe pawn still needs five moves, and Black’s king is close enough to step inside.',
          refutationFailText: 'That leaves Black’s king outside the square, and the pawn gets away.\nStep into the square instead.',
          claims: [
            { line: ['b2b4'], side: 'white', result: 'win' },
          ],
        },
        {
          id: 'run',
          kind: 'convert-it',
          concept: 'square',
          fen: '8/8/8/6k1/1P6/8/8/7K w - - 0 1',
          goal: 'promote',
          maxLearnerMoves: 12,
          expect: 'win',
          prompt: 'You’re winning.\nRun the pawn home and promote it.',
          explanation: 'Pushing at once was the only way to win.\nb5 shrank the square before Black’s king could step in.',
          failText: 'That gave Black’s king time to step into the square.\nEvery pawn push shrinks the square, so push first.',
          claims: [
            { line: ['b4b5'], side: 'white', result: 'win' },
          ],
        },
        {
          id: 'catch-it',
          kind: 'hold-the-draw',
          concept: 'square',
          fen: '8/8/1k6/8/6P1/8/8/K7 b - - 0 1',
          attacker: 'prefer-pawn-push',
          surviveMoves: 10,
          expect: 'draw',
          prompt: 'You’re Black, and it’s a draw.\nStep into the square and catch the g-pawn.',
          explanation: 'Your king stayed inside the square after every push, so the pawn never got away.\nBare kings is a draw.',
          failText: 'That step left the square, and now the pawn outruns your king.\nRebuild the square after every push and keep your king inside it.',
        },
      ],
    },
    {
      lessonId: 'opposition-white-to-move',
      title: 'Opposition',
      intro: 'Three drills on the opposition.\nWatch whose move it is.',
      items: [
        {
          id: 'steps-aside',
          kind: 'safe-or-blunder',
          concept: 'opposition',
          fen: '8/3k4/8/8/3K4/3P4/8/8 b - - 0 1',
          proposedMove: 'd7e6',
          expect: 'blunder',
          refutationSolution: 'd4c5',
          prompt: 'Black plays Ke6.\nSafe or blunder?',
          explanation: 'Ke6 no longer meets White’s king head-on.\nWhite’s king walks past with Kc5, or takes the opposition with Ke4, and escorts the pawn home.\nKd6, taking the opposition, was the only move that held.',
          failText: 'Look at the kings after Ke6.\nThey no longer face each other, so White’s king can get past.',
          refutationFailText: 'That gives Black time to face your king again.\nUse the gap Ke6 left: go around it with Kc5.',
          claims: [
            { line: ['d7d6'], side: 'black', result: 'draw' },
            { line: ['d7e6', 'd4e4'], side: 'white', result: 'win' },
          ],
        },
        {
          id: 'win-with-the-opposition',
          kind: 'convert-it',
          concept: 'opposition',
          fen: '8/8/3k4/8/2K5/3P4/8/8 w - - 0 1',
          goal: 'promote',
          maxLearnerMoves: 30,
          expect: 'win',
          prompt: 'You’re winning.\nTake the opposition, then walk the pawn home and promote it.',
          explanation: 'You kept the opposition when it mattered and walked the pawn home.\nThat is the winning method in endings like this one.',
          failText: 'That move let the win slip to a draw.\nWhen the kings face off, make sure Black is the one who has to move.',
        },
        {
          id: 'hold-the-opposition',
          kind: 'hold-the-draw',
          concept: 'opposition',
          fen: '8/2k5/8/8/2K5/2P5/8/8 b - - 0 1',
          attacker: 'trickiest',
          surviveMoves: 10,
          expect: 'draw',
          prompt: 'You’re Black, and it’s a draw.\nHold it: meet White’s king head-on.',
          explanation: 'You took the opposition whenever White’s king came forward, so the pawn never got through.',
          failText: 'That let White’s king get in front of its pawn.\nWhen White’s king steps forward, face it with one square between the kings.',
        },
      ],
    },
  ],
};
