#!/usr/bin/env node

// Advanced Pawn Endgames course builder. Each course row is one chained
// lesson: its examples share a sequenceId and are played in order on the
// Learn page. Only the first example is listed in learnLineIds.

import { writeCourseJson } from './output.mjs';
import { buildSequenceLine, paragraphs } from './lib/buildSequenceLine.mjs';

const DRAWS = 'pawn-endgame-draws-1';

const drawExamples = [
  {
    id: DRAWS,
    name: 'Pawn Endgame Draws',
    techniqueSummary: 'Save lost-looking pawn endings with opposition, corner fortresses, stalemate and exact king routes.',
    distinctnessNote: 'Rule of the Square from the defending side: the king enters the pawn’s square in time.',
    startFen: '8/8/2k5/8/7P/8/8/K7 b - - 0 1',
    learnerSide: 'black',
    expectedResult: 'draw',
    moves: ['c6d5', 'h4h5', 'd5e6', 'h5h6', 'e6f7', 'h6h7', 'f7g7', 'h7h8q', 'g7h8'],
    coachText: {
      1: paragraphs('Welcome to Pawn Endgame Draws.', 'White’s king cannot help this pawn, so everything depends on your king.', 'Imagine the square running from h4 to h8. If your king gets inside it in time, the pawn can be caught.', 'Play Kd5.'),
      3: paragraphs('Head for the promotion corner, not for the pawn’s current square.', 'Play Ke6.'),
      5: paragraphs('Keep following the pawn toward h8.', 'Play Kf7.'),
      7: paragraphs('The king reaches the corner before the pawn queens.', 'Play Kg7.'),
      9: paragraphs('White’s new queen can be captured at once.', 'Play Kxh8.'),
    },
    completionText: paragraphs('Draw saved.', 'The Rule of the Square told you the king could catch the pawn before you calculated every move.', 'If you can enter the square in time, head toward the promotion corner, not merely toward the pawn’s current square.'),
  },
  {
    id: 'pawn-endgame-draws-2',
    name: 'Pawn Endgame Draws',
    techniqueSummary: 'Save lost-looking pawn endings with opposition, corner fortresses, stalemate and exact king routes.',
    distinctnessNote: 'Direct opposition against a king and pawn: stay in front of the pawn and drop back only when it forces you.',
    startFen: '8/8/1k6/8/8/1KP5/8/8 b - - 0 1',
    learnerSide: 'black',
    expectedResult: 'draw',
    moves: ['b6b5', 'c3c4', 'b5c5', 'b3c3', 'c5c6', 'c3d4', 'c6d6', 'c4c5', 'd6d7', 'd4d5', 'd7c7', 'c5c6', 'c7c8', 'd5d6', 'c8d8'],
    coachText: {
      1: paragraphs('White wants to put the king in front of the c-pawn and force you away.', 'Keep the opposition: put your king directly in front of White’s king, with one square between them.', 'Play Kb5.'),
      3: paragraphs('The pawn checked you, so step in front of it.', 'Play Kc5.'),
      5: paragraphs('Stay in front of the pawn.', 'Play Kc6.'),
      7: paragraphs('White’s king keeps approaching, so match it.', 'Play Kd6.'),
      9: paragraphs('Stay directly in front of the pawn.', 'Play Kd7.'),
      11: paragraphs('The pawn cannot make progress while you match White’s king.', 'Play Kc7.'),
      13: paragraphs('This is the key defensive move.', 'Do not step to d8 too early. Stay directly in front of the pawn and force White’s king to approach.', 'Play Kc8.'),
      15: paragraphs('White’s king has come up, so you can now step to d8.', 'Play Kd8.'),
    },
    completionText: paragraphs('The pawn cannot make progress.', 'Every time White’s king approached, you matched it. Every time the pawn advanced, you dropped back toward the promotion square.', 'Stay in front of the pawn and give ground only when the pawn itself forces you back. One wrong king square can turn a draw into a loss.'),
  },
  {
    id: 'pawn-endgame-draws-3',
    name: 'Pawn Endgame Draws',
    techniqueSummary: 'Save lost-looking pawn endings with opposition, corner fortresses, stalemate and exact king routes.',
    distinctnessNote: 'The rook-pawn corner: against an a-pawn, the defending king holds a8 and cannot be outflanked.',
    startFen: 'k7/8/8/PK6/8/8/8/8 b - - 0 1',
    learnerSide: 'black',
    expectedResult: 'draw',
    moves: ['a8b8', 'b5b6', 'b8a8', 'a5a6', 'a8b8', 'a6a7', 'b8a8'],
    coachText: {
      1: paragraphs('White’s king is already in front of the pawn.', 'Against a central pawn this would often be losing, but this is an a-pawn.', 'Stay near the only promotion square that matters. Play Kb8.'),
      3: paragraphs('Return to the corner.', 'Play Ka8.'),
      5: paragraphs('White’s pawn is advancing, but you keep the corner.', 'Play Kb8.'),
      7: paragraphs('The check does not change the result.', 'Play Ka8.'),
    },
    completionText: paragraphs('Fortress reached.', 'White’s pawn is on the seventh rank and its king is beside it, but there is still no way to drive your king out of a8.', 'Against a rook pawn, the corner is often the whole game. If the defending king reaches the promotion corner, king and rook pawn against king is usually a draw.'),
  },
  {
    id: 'pawn-endgame-draws-4',
    name: 'Pawn Endgame Draws',
    techniqueSummary: 'Save lost-looking pawn endings with opposition, corner fortresses, stalemate and exact king routes.',
    distinctnessNote: 'A defensive pawn sacrifice: giving up the a-pawn forces White’s b-pawn onto the a-file as a rook pawn.',
    startFen: '8/8/5k2/8/p7/2K5/1P6/8 b - - 1 1',
    learnerSide: 'black',
    expectedResult: 'draw',
    moves: ['a4a3', 'b2a3', 'f6e6', 'c3b4', 'e6d7', 'b4b5', 'd7c7'],
    coachText: {
      1: paragraphs('Your a-pawn is doomed, so saving it is not the goal.', 'Offer it. If White captures with the b-pawn, that pawn lands on the a-file as a rook pawn.', 'Rook pawns are much easier to draw against than b-pawns. Play a3.'),
      3: paragraphs('Now forget the pawn you sacrificed.', 'Head toward the a8 promotion corner. Play Ke6.'),
      5: paragraphs('Keep heading for the corner. Play Kd7.'),
      7: paragraphs('You are close to the corner now. Play Kc7.'),
    },
    completionText: paragraphs('You changed the ending.', 'Black did not save the a-pawn. Black used it to push White into a rook-pawn ending, where the corner gives the defender drawing chances.', 'When material cannot be saved, change the kind of ending you are defending. A defensive pawn sacrifice can be worth far more than the pawn itself.'),
  },
  {
    id: 'pawn-endgame-draws-5',
    name: 'Pawn Endgame Draws',
    techniqueSummary: 'Save lost-looking pawn endings with opposition, corner fortresses, stalemate and exact king routes.',
    distinctnessNote: 'Corresponding squares: the defending king matches Black’s king square for square, rather than simple opposition.',
    startFen: '8/8/8/4p1p1/8/5P2/8/3k2K1 w - - 0 1',
    learnerSide: 'white',
    expectedResult: 'draw',
    moves: ['g1h1', 'd1d2', 'h1h2', 'd2d3', 'h2h3', 'd3d4', 'h3g4', 'd4e3', 'g4g3', 'e3e2', 'g3g2', 'e2d1', 'g2h1'],
    coachText: {
      1: paragraphs('Black has two connected pawns and an active king, so there is no simple “stand in front of the pawn” answer.', 'Corresponding squares are the squares your king must occupy to match each square Black’s king takes. If your king always answers on the matching square, Black’s king can never reach the squares in front of the pawns.', 'Do not rush toward the pawns. Play Kh1.'),
      3: paragraphs('Keep matching Black’s king. Play Kh2.'),
      5: paragraphs('Your king reaches the matching square. Play Kh3.'),
      7: paragraphs('Now White steps toward the pawns, because Black’s king has reached its invasion square. Play Kg4.'),
      9: paragraphs('Stay on the matching squares. Play Kg3.'),
      11: paragraphs('Keep following Black’s king. Play Kg2.'),
      13: paragraphs('The position repeats, and Black cannot break through. Play Kh1.'),
    },
    completionText: paragraphs('The position repeats, and Black cannot break through.', 'This is corresponding squares: when Black’s king occupies one critical square, White’s king must occupy its matching defensive square.', 'Opposition is only the simplest form of corresponding squares. In more complex endings, the right defensive square may be diagonal or several files away.'),
  },
  {
    id: 'pawn-endgame-draws-6',
    name: 'Pawn Endgame Draws',
    techniqueSummary: 'Save lost-looking pawn endings with opposition, corner fortresses, stalemate and exact king routes.',
    distinctnessNote: 'Kamsky–Kramnik, Nice 2009: hold the promotion square until White’s only progress produces stalemate.',
    startFen: '5k2/8/2K1P3/8/8/8/8/8 b - - 0 1',
    learnerSide: 'black',
    expectedResult: 'draw',
    terminal: 'stalemate',
    moves: ['f8e7', 'c6d5', 'e7e8', 'd5d6', 'e8d8', 'e6e7', 'd8e8', 'd6e6'],
    coachText: {
      1: paragraphs('White’s king is active and the e-pawn is on the sixth rank.', 'This still draws. Stay close enough to e8 that White can never promote without giving you the square.', 'Play Ke7.'),
      3: paragraphs('Hold the promotion square. Play Ke8.'),
      5: paragraphs('Keep the king in the drawing zone. Play Kd8.'),
      7: paragraphs('Return to e8, and White runs out of useful moves. Play Ke8.'),
    },
    completionText: paragraphs('Stalemate saves the draw.', 'Black never captured the pawn. The whole defence was about controlling e8 and leaving White with no useful king move.', 'Stalemate is a defensive resource you can aim for. In king-and-pawn endings, the defender’s lack of moves can be exactly what saves the game.'),
  },
  {
    id: 'pawn-endgame-draws-7',
    name: 'Pawn Endgame Draws',
    techniqueSummary: 'Save lost-looking pawn endings with opposition, corner fortresses, stalemate and exact king routes.',
    distinctnessNote: 'The Réti study: one diagonal king route serves two distant goals at once.',
    startFen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1',
    learnerSide: 'white',
    expectedResult: 'draw',
    moves: ['h8g7', 'h5h4', 'g7f6', 'a6b6', 'f6e5', 'b6c6', 'e5f4'],
    coachText: {
      1: paragraphs('This looks hopeless. Black’s king can take your c-pawn, and your king seems too far away to catch the h-pawn.', 'The Réti idea: one king move can serve two aims. Your king needs to stop the h-pawn and stay close enough to protect your own c-pawn.', 'Find a king move that moves toward both goals. Play Kg7.'),
      3: paragraphs('Your king is now close enough to support the c-pawn, and to catch the h-pawn if Black keeps running. Play Kf6.'),
      5: paragraphs('Keep both goals in reach. Play Ke5.'),
      7: paragraphs('Play Kf4.'),
    },
    completionText: paragraphs('Both threats neutralize each other.', 'Black had time to capture your c-pawn only because the h-pawn had to stop running. Your king’s diagonal route made one king do two jobs.', 'The Réti principle: king geometry is not measured only in straight lines. A diagonal king route can move toward two distant objectives at once.'),
  },
  {
    id: 'pawn-endgame-draws-8',
    name: 'Pawn Endgame Draws',
    techniqueSummary: 'Save lost-looking pawn endings with opposition, corner fortresses, stalemate and exact king routes.',
    distinctnessNote: 'Yates–Tartakower, Bad Homburg 1927: the natural capture loses, and one waiting move keeps the draw.',
    startFen: '8/8/8/1p6/1Pk5/K7/1p6/8 w - - 0 1',
    learnerSide: 'white',
    expectedResult: 'draw',
    moves: ['a3a2', 'c4b4', 'a2b2'],
    refutations: {
      1: {
        a3b2: paragraphs('The capture loses.', 'After Kxb2, Black answers Kxb4, and the king-and-pawn ending that follows is lost for White.', 'Black gets the king position and the move order it needs.', 'You need to pass the move back to Black first. Play Ka2 instead.'),
      },
    },
    coachText: {
      1: paragraphs('Black’s b2-pawn is sitting next to your king. The obvious move is to take it.', 'Do not take automatically. Calculate what happens to the other b-pawn after the capture.', 'Refuse the pawn for one move. The waiting move changes whose turn it is in the ending. Play Ka2.'),
      3: paragraphs('Black has had to resolve the queenside first.', 'The resulting king-and-pawn ending has the move order White needs. Play Kxb2.'),
    },
    completionText: paragraphs('Same material. Different move order. Draw.', 'The natural immediate capture lost, while Ka2 changed whose turn it was in the resulting ending.', 'In pawn endings, capturing is not automatically progress. Sometimes the only drawing move is a quiet waiting move.'),
  },
];

const lines = drawExamples.map((example, index) => buildSequenceLine({
  ...example,
  sequenceId: DRAWS,
  sequenceIndex: index + 1,
  sequenceCount: drawExamples.length,
}));

const course = {
  id: 'advanced-pawn-endgames',
  trackId: 'pawn-endgames',
  title: 'Advanced Pawn Endgames',
  description: 'The drawing resources, tempo manoeuvres, breakthroughs, and unusual king routes that decide harder pawn endings.',
  learnLineIds: [DRAWS],
  lines,
};

writeCourseJson('static/courses/advanced-pawn-endgames.json', course);
process.stdout.write(`wrote ${lines.length} Advanced Pawn Endgames examples (${course.learnLineIds.length} course row)\n`);
