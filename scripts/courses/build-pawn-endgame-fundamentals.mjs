#!/usr/bin/env node

// Deterministic Pawn Endgame Fundamentals course builder. The first two
// positions were previously verified against the local Syzygy tablebase in
// build-square-of-the-pawn.mjs; later user-supplied PGNs are replayed move by
// move and checked for their claimed terminal result before being written.

import { Chess } from 'chess.js';
import { writeCourseJson } from './output.mjs';
import { applyFunnyCopy } from './lib/funnyCopy.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildSequenceLine } from './lib/buildSequenceLine.mjs';
import { verifyScenes, verifySceneTails, requireExpectedResults, UNSETTLED_SCENES } from './lib/verifyLesson.mjs';
import { saveTbCache } from './lib/tablebase.mjs';
import { creatingPassedPawnScenes } from './lessons/creating-a-passed-pawn.mjs';
import { applyFunnyPawnEndgameCopy } from './lessons/funny-coaching-pawn-endgame.mjs';
import { promotingPassedPawnScenes } from './lessons/promoting-a-passed-pawn.mjs';
import { pawnRaceScenes } from './lessons/pawn-race.mjs';

// Pawn Breakthroughs is one entry on the course page. Its eight examples are
// chained with sequenceId/sequenceIndex/sequenceCount (see Line in
// src/lib/courses/types.ts), so the Learn page plays them one after another
// with a "Continue" between them. Only the first example is listed in
// learnLineIds, and it shares the sequence id so progress lands on the row.
const BREAKTHROUGH_SEQUENCE = 'pawn-breakthroughs';

// Each sentence gets its own paragraph (blank line between), so the Learn
// page's coachParagraphs() renders them as separate short blocks.
const paragraphs = (...sentences) => sentences.join('\n\n');

const breakthroughExamples = [
  {
    id: 'pawn-breakthroughs',
    name: 'Pawn Breakthroughs',
    techniqueSummary: 'Learn when sacrificing a pawn creates something more valuable: an unstoppable passed pawn.',
    distinctnessNote: 'Deflect the blocker: one pawn sacrificed to pull the defender off the file of its neighbour.',
    startFen: '7k/1p6/8/PP6/8/8/8/6K1 w - - 0 1',
    learnerSide: 'white',
    verify: true,
    expectedResult: 'win', // tablebase: this 5-piece start is a win for White (CC-021)
    moves: ['a5a6', 'b7a6', 'b5b6'],
    coachText: {
      1: paragraphs("A passed pawn can be worth more than the pawns you give up to create it.", "Black’s b-pawn is stopping both of your pawns.", "You do not have to save both.", "Offer the a-pawn as bait. If Black takes it, the b-pawn leaves the b-file.", "Play a6."),
      3: paragraphs("Black’s b-pawn took the bait, so it has left the b-file.", "Your b-pawn is now passed. No black pawn can stop it.", "The black king is too far away to catch it.", "Play b6."),
    },
    completionText: paragraphs("That’s the breakthrough.", "You gave up the a-pawn to pull the blocker away.", "Sacrifice one pawn to deflect the pawn that stops another."),
  },
  {
    id: 'pawn-breakthroughs-2',
    name: 'Pawn Breakthroughs',
    techniqueSummary: 'Learn when sacrificing a pawn creates something more valuable: an unstoppable passed pawn.',
    distinctnessNote: 'The classic three-versus-three wedge: the middle pawn attacks both sides of the chain.',
    startFen: '8/ppp5/8/PPP5/8/7k/8/7K w - - 0 1',
    learnerSide: 'white',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: b6 #+19
    moves: ['b5b6', 'c7b6', 'a5a6', 'b7a6', 'c5c6'],
    coachText: {
      1: paragraphs("Three pawns against three, and nothing seems to move.", "The middle pawn is the key. From b6 it attacks both a7 and c7 at once.", "Black cannot defend both, so the chain has to break.", "Play b6."),
      3: paragraphs("Black took on b6 with the c-pawn, so the c-pawn has left c7.", "Now the a-pawn is the bait.", "If Black takes it with the b-pawn, the b-file opens for your c-pawn.", "Play a6."),
      5: paragraphs("Both of Black’s blockers have been pulled away.", "Your c-pawn is now passed and has a clear road to promotion.", "You gave up two pawns to create one passer.", "Play c6."),
    },
    completionText: paragraphs("Two pawns were sacrificed so one could run.", "The middle pawn forces Black to capture.", "The outside pawn on the other side then pulls away the last blocker.", "If Black takes on b6 with the a-pawn instead, the sides swap and the c-pawn still breaks through."),
  },
  {
    id: 'pawn-breakthroughs-3',
    name: 'Pawn Breakthroughs',
    techniqueSummary: 'Learn when sacrificing a pawn creates something more valuable: an unstoppable passed pawn.',
    distinctnessNote: 'Defence: sometimes the best answer to a breakthrough is to change the structure before the wedge exists.',
    startFen: '7k/5ppp/8/5PPP/8/8/8/K7 b - - 0 1',
    learnerSide: 'black',
    skipGate: true,
    expectedResult: 'draw', // Stockfish 18, 45 s: Kg8/f6/g6 all 0.00 d145
    moves: ['g7g6', 'h5g6', 'h7g6', 'f5f6'],
    coachText: {
      1: paragraphs("White is threatening the classic g6 breakthrough.", "You could wait for the sacrifice, but it is better to change the structure first.", "Moving your g-pawn to g6 removes White’s clean wedge.", "Play g6."),
      3: paragraphs("White has taken on g6, so now you recapture.", "After the h-pawn recaptures, White no longer has the two-pawn wedge.", "Play hxg6."),
    },
    completionText: paragraphs("The breakthrough has been stopped.", "White still has pawns, but it has no forcing wedge.", "When you defend, ask two questions: can I break through, and can my opponent?"),
  },
  {
    id: 'pawn-breakthroughs-4',
    name: 'Pawn Breakthroughs',
    techniqueSummary: 'Learn when sacrificing a pawn creates something more valuable: an unstoppable passed pawn.',
    distinctnessNote: 'Pomar–Cuadras, Olot 1974: several pawn levers while both kings are active, with Black to play.',
    startFen: '8/8/3K1k2/5p1p/4p1p1/4P1P1/5PP1/8 b - - 0 1',
    learnerSide: 'black',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: f4 #+21
    moves: ['f5f4', 'd6d5', 'h5h4', 'd5e4', 'f4f3', 'g2f3', 'h4h3'],
    coachText: {
      1: paragraphs("This does not look like the textbook pattern, but Black can still win.", "The idea is to create threats on neighbouring files faster than White can defend them.", "Play f4 first. It gives White two ways to capture, and both create a problem.", "If the g-pawn takes on f4, the h-pawn can break through.", "If the e-pawn takes, ...h4 lets the g- and e-pawns create another passer.", "Play f4."),
      3: paragraphs("White’s king has come forward into the centre.", "Black does not rush one pawn.", "The h-pawn opens a second lever while White’s king is busy.", "Play h4."),
      5: paragraphs("White’s king has taken on e4.", "Now the f-pawn becomes the sacrifice.", "Play f3."),
      7: paragraphs("The g-pawn has been dragged onto f3.", "Now the h-pawn has a clear path.", "Play h3."),
    },
    completionText: paragraphs("The h-pawn breaks through.", "This is the same idea as the simple examples, but it is spread across several files.", "Create one threat, force the defender to react, then release a different pawn.", "A breakthrough is a mechanism, not a shape."),
  },
  {
    id: 'pawn-breakthroughs-5',
    name: 'Pawn Breakthroughs',
    techniqueSummary: 'Learn when sacrificing a pawn creates something more valuable: an unstoppable passed pawn.',
    distinctnessNote: 'Capablanca–Conde, Hastings 1919: passed-pawn threats on both wings until one king cannot cover them.',
    startFen: '8/3k1p2/5p1p/p1p2P2/P1PpKPPP/1P6/8/8 w - - 0 1',
    learnerSide: 'white',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: h5 +199.68
    moves: ['b3b4', 'a5b4', 'a4a5', 'd7c7', 'g4g5', 'f6g5', 'f4g5', 'h6g5', 'h4g5', 'b4b3', 'e4d3', 'c7d7', 'g5g6', 'f7g6', 'f5g6'],
    coachText: {
      1: paragraphs("Black’s king looks active enough to hold everything.", "White wins by creating passed-pawn threats on both wings.", "Start on the queenside. b4 forces Black to decide what happens to the a- and c-pawns.", "If Black captures with the c-pawn instead, White can take on d4 and use the kingside break.", "Play b4."),
      3: paragraphs("Black’s a-pawn has left the a-file.", "Use the space it gave you.", "Play a5."),
      5: paragraphs("Black’s king is now busy on the queenside.", "That is your cue to switch wings.", "Play g5."),
      7: paragraphs("Keep opening files.", "Play fxg5."),
      9: paragraphs("One more capture creates the kingside passer.", "Play hxg5."),
      11: paragraphs("Black now has a passer too.", "Do not panic.", "Bring your king close enough to contain it.", "Play Kd3."),
      13: paragraphs("Now force the final kingside exchange.", "Play g6."),
      15: paragraphs("Black has taken on g6, so recapture.", "Black cannot stop both sides.", "The queenside break pulled the king one way. The kingside break created a second passer on the other side.", "Play fxg6."),
    },
    completionText: paragraphs("Sometimes the breakthrough is not one combination.", "It is making the king choose which fire to put out."),
  },
  {
    id: 'pawn-breakthroughs-6',
    name: 'Pawn Breakthroughs',
    techniqueSummary: 'Learn when sacrificing a pawn creates something more valuable: an unstoppable passed pawn.',
    distinctnessNote: 'Camacho Martínez–Hernández, Cuba 1995: the winning break is delayed several moves, and the order matters.',
    startFen: '8/2p1k3/3p3p/2PP1pp1/1P1K1P2/6P1/8/8 w - - 0 1',
    learnerSide: 'white',
    skipGate: true,
    // Stockfish 18, 45 s root search gives g4 0.00 (d25), but restricted search on
    // the line move gives g4 +6.38 (d37): contradictory, so this stays unsettled
    // (see UNSETTLED_SCENES in scripts/courses/lib/verifyLesson.mjs).
    moves: ['g3g4', 'f5g4', 'f4f5', 'd6c5', 'b4c5', 'g4g3', 'd4e3', 'g5g4', 'c5c6', 'h6h5', 'f5f6', 'e7f6', 'd5d6'],
    coachText: {
      1: paragraphs("This position has several pawn breaks, but only one sequence wins.", "Do not stop calculating when the first pawn is sacrificed.", "g4 forces Black’s f-pawn to capture, pulling it away from f5.", "Play g4."),
      3: paragraphs("The f-pawn has left f5.", "Now create a passer candidate before Black reorganizes.", "Play f5."),
      5: paragraphs("Black took your c5-pawn with check.", "Recapture with the b-pawn, which keeps your queenside connected.", "Play bxc5."),
      7: paragraphs("Black has a dangerous passer on g3.", "Bring your king toward it without losing your own breakthrough.", "Play Ke3."),
      9: paragraphs("Now comes the hardest decision in the position.", "Pushing the d-pawn straight away is too soon.", "If you push it first, Black blocks with ...d5, and the race no longer works.", "c6 is a delayed breakthrough. Make the c-pawn threat first, then the d-pawn runs.", "Play c6."),
      11: paragraphs("Now use the f-pawn with tempo.", "The push gives check to Black’s king on e7.", "Play f6+."),
      13: paragraphs("Black’s king was dragged to f6.", "The d-pawn was waiting behind the tactic.", "Now it runs to promotion.", "Play d6."),
    },
    completionText: paragraphs("A breakthrough can be delayed by several moves.", "Do not stop calculating after the sacrifice.", "Calculate until you know which pawn survives."),
  },
  {
    id: 'pawn-breakthroughs-7',
    name: 'Pawn Breakthroughs',
    techniqueSummary: 'Learn when sacrificing a pawn creates something more valuable: an unstoppable passed pawn.',
    distinctnessNote: 'The hidden g4! breakthrough, after Black’s ...g5: a sacrifice that opens a king route and a promotion race.',
    startFen: '8/8/1p3p2/4k1pp/p3P2P/P3K1P1/1P6/8 w - - 0 1',
    learnerSide: 'white',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: g4 +20.6
    moves: ['g3g4', 'h5g4', 'h4h5', 'e5e6', 'e3f2', 'e6f7', 'f2g3', 'f7g7', 'g3g4', 'g7h6', 'g4f5', 'h6h5', 'f5f6', 'g5g4', 'e4e5', 'g4g3', 'e5e6', 'g3g2', 'e6e7', 'g2g1q', 'e7e8q'],
    coachText: {
      1: paragraphs("Black has just played ...g5, expecting to fix your kingside.", "There is one breakthrough that turns the position around.", "Offer the g-pawn. Whichever black pawn captures, you gain either a passed pawn or a route for your king.", "Play g4."),
      3: paragraphs("Do not recapture yet.", "Create the passer first.", "Play h5."),
      5: paragraphs("Black’s king must come toward the h-pawn.", "That gives your king a route into the kingside.", "Play Kf2."),
      7: paragraphs("Bring your king around to attack the pawns from behind.", "Play Kg3."),
      9: paragraphs("The sacrificed pawn has done its job.", "Your king now takes the pawn that captured it, and the kingside is open.", "Play Kxg4."),
      11: paragraphs("Keep walking toward the black pawns.", "Play Kf5."),
      13: paragraphs("Take the pawn on f6 and the kingside is cleared.", "Play Kxf6."),
      15: paragraphs("Now the e-pawn is the decisive passer.", "Race it up the board.", "Play e5."),
      17: paragraphs("Play e6."),
      19: paragraphs("Your pawn does not have to queen first.", "It just has to queen with check.", "Play e7."),
      21: paragraphs("Black promoted first, but e8=Q+ is check.", "Black gets no free move with the new queen.", "Play e8=Q+."),
    },
    completionText: paragraphs("Black promoted first and still lost the race.", "A breakthrough can be correct even when the opponent queens first.", "Calculate checks, not just promotion order."),
  },
  {
    id: 'pawn-breakthroughs-8',
    name: 'Pawn Breakthroughs',
    techniqueSummary: 'Learn when sacrificing a pawn creates something more valuable: an unstoppable passed pawn.',
    distinctnessNote: 'Havasi–Reko, Budapest 1976: no pattern is announced, so calculate the structure yourself.',
    startFen: '8/6p1/8/p1p1p1kP/1p1pP1P1/1P1P3K/1PP5/8 b - - 0 1',
    learnerSide: 'black',
    skipGate: true,
    expectedResult: 'win', // Stockfish 18, 45 s: c4 +81.2
    moves: ['c5c4', 'b3c4', 'a5a4', 'c4c5', 'a4a3', 'b2a3', 'b4a3', 'c5c6', 'a3a2', 'c6c7', 'a2a1q', 'c7c8q', 'a1f1'],
    coachText: {
      1: paragraphs("Black is to move, and Black wins.", "There is no textbook wedge, and no clue which wing matters.", "...c4! looks like giving a pawn away.", "It forces White’s b-pawn to leave b3, which changes the whole queenside.", "Play c4."),
      3: paragraphs("The b-pawn has been pulled away.", "Use the a-pawn now.", "Play a4."),
      5: paragraphs("Push the a-pawn one more step.", "Play a3."),
      7: paragraphs("White took on a3 with the b-pawn.", "What did that capture leave behind?", "The b4-pawn can recapture on a3 and become the runner.", "Play bxa3."),
      9: paragraphs("Now the a-pawn is the runner.", "Do not get distracted by White’s c-pawn.", "Play a2."),
      11: paragraphs("The pawn has reached the last rank.", "Play a1=Q."),
      13: paragraphs("Both sides have promoted.", "The breakthrough only works if your new queen arrives with tempo.", "Play Qf1+."),
    },
    completionText: paragraphs("That is a real breakthrough calculation.", "...c4! deflected White’s structure, created an outside passer, won the promotion race by a tempo, and gave Black the first check.", "Find the pawn you want to free, identify what stops it, and calculate whether a sacrifice can drag that defender away."),
  },
].map((example, index) => ({
  ...example,
  sequenceId: BREAKTHROUGH_SEQUENCE,
  sequenceIndex: index + 1,
  sequenceCount: 8,
  variants: [],
}));

// Distant Opposition: nine examples copied from the database custom level
// set (distant-opposition-1..9), one row on the course page.
const distantOppositionExamples = [
  {
    id: "distant-opposition-1",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 1 of 9.",
    startFen: "8/8/8/3kp3/8/8/8/4K3 w - - 0 1",
    learnerSide: 'white',
    sceneRole: 'experiment',
    verify: true,
    moves: ["e1d2","d5d4","d2e2","d4e4"],
    betterMoves: {
      1: { e1d1: paragraphs('Kd1 is exactly right. It is the only move that keeps the draw: it takes the distant opposition.', 'We will play it in example 5.', 'First, let’s see why the other king moves fail. Play Kd2.') },
    },
    coachText: {
      1: paragraphs("Distant opposition is when the kings face each other with either three or five squares between them.", "If it were Black’s move, we could meet the king wherever it went and take the opposition, forcing a draw.", "But here it is our move, and we have five options.", "Let’s try Kd2.", "Play Kd2."),
      3: paragraphs("Black takes the opposition, which means we are going to lose.", "Whichever way we go, Black will go the other way and roll out the red carpet for the pawn.", "Let’s try to avoid reaching this position.", "Play Ke2."),
    },
    funnyCoachText: {
      1: paragraphs("Distant opposition means the kings face each other with three or five squares between them. The side to move matters: if Black had to move, we could answer either way and keep the opposition.", "But it’s our move, and we have five options. This is a test of what goes wrong, so try Kd2.", "Play Kd2."),
      3: paragraphs("Black takes the opposition, which means our position is losing.", "Whichever way we move, Black goes the other way and escorts the pawn forward.", "Black’s king has your route on Find My Friends. Let’s rewind and avoid this.", "Play Ke2."),
    },
    completionText: paragraphs("Let’s try a different move this time."),
    funnyCompletionText: paragraphs("Black took the opposition and the position is losing.", "The king had your route on Find My Friends. Let’s rewind and try another move. 💀"),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 1,
    sequenceCount: 9,
    variants: [],
  },
  {
    id: "distant-opposition-2",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 2 of 9.",
    startFen: "8/8/8/3kp3/8/8/8/4K3 w - - 0 1",
    learnerSide: 'white',
    sceneRole: 'experiment',
    verify: true,
    moves: ["e1e2","d5e4"],
    betterMoves: {
      1: { e1d1: paragraphs('Kd1 is exactly right. It is the only move that keeps the draw: it takes the distant opposition.', 'We will play it in example 5.', 'First, let’s see what goes wrong with Ke2. Play Ke2.') },
    },
    coachText: {
      1: paragraphs("Let’s see what happens if we try Ke2.", "Play Ke2."),
    },
    funnyCoachText: {
      1: paragraphs("Let’s try Ke2 and see why the kings are playing 4D chess.", "Black takes the distant opposition, so we cannot force the draw from here. One king move, and the whole plan gets ratioed. 💀", "Play Ke2."),
    },
    completionText: paragraphs("Whoops.", "We were trying to avoid Black taking the opposition.", "That won’t work.", "Let’s try another move."),
    funnyCompletionText: paragraphs("Welp, Black took the opposition and our plan got cooked. 💀", "Let’s rewind and try a different king move."),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 2,
    sequenceCount: 9,
    variants: [],
  },
  {
    id: "distant-opposition-3",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 3 of 9.",
    startFen: "8/8/8/3kp3/8/8/8/4K3 w - - 0 1",
    learnerSide: 'white',
    sceneRole: 'experiment',
    verify: true,
    moves: ["e1f1","d5d4","f1e2","d4e4"],
    betterMoves: {
      1: { e1d1: paragraphs('Kd1 is exactly right. It is the only move that keeps the draw: it takes the distant opposition.', 'We will play it in example 5.', 'First, let’s see what goes wrong with Kf1. Play Kf1.') },
    },
    coachText: {
      1: paragraphs("Let’s try Kf1.", "If Black’s king steps forward, we can take the opposition by moving our king up the file, which would be great for us.", "Play Kf1."),
      3: paragraphs("Unfortunately, Black has a better move: the king goes to d4.", "If we go to f2, Black’s king heads for d3 and rolls out the red carpet for the pawn.", "If we go to e2 instead, the same problem appears.", "Play Ke2."),
    },
    funnyCoachText: {
      1: paragraphs("Try Kf1. If Black steps forward, we can move our king up the file and take the opposition. That would be a rare W.", "Play Kf1."),
      3: paragraphs("Black finds Kd4, and suddenly the pawn has an escort service.", "Kf2 lets the black king reach d3; Ke2 runs into the same problem. Either way, Black clears a path for the pawn and we cannot hold the draw.", "The king has a whole getaway plan. 💀", "Play Ke2."),
    },
    completionText: paragraphs("Once again, Black has the opposition...", "Two more tries left."),
    funnyCompletionText: paragraphs("Black found the better move and kept the opposition. Our king cannot stop the pawn now.", "Two more tries left. The king is still allowed a redemption arc. 💀"),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 3,
    sequenceCount: 9,
    variants: [],
  },
  {
    id: "distant-opposition-4",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 4 of 9.",
    startFen: "8/8/8/3kp3/8/8/8/4K3 w - - 0 1",
    learnerSide: 'white',
    sceneRole: 'experiment',
    verify: true,
    moves: ["e1f2","d5d4","f2e2","d4e4"],
    betterMoves: {
      1: { e1d1: paragraphs('Kd1 is exactly right. It is the only move that keeps the draw: it takes the distant opposition.', 'We will play it in example 5.', 'First, let’s test the last of the other king moves. Play Kf2.') },
    },
    coachText: {
      1: paragraphs("Let’s try Kf2 this time.", "Play Kf2."),
      3: paragraphs("This is diagonal opposition.", "So again, we are in trouble.", "Play Ke2."),
    },
    completionText: paragraphs("Back here again...", "Let’s try the last option."),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 4,
    sequenceCount: 9,
    variants: [],
  },
  {
    id: "distant-opposition-5",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 5 of 9.",
    startFen: "8/8/8/3kp3/8/8/8/4K3 w - - 0 1",
    learnerSide: 'white',
    verify: true,
    expectedResult: 'draw', // tablebase: this 3-piece start draws with best play (CC-031)
    moves: ["e1d1","d5d4","d1d2","d4e4","d2e2"],
    coachText: {
      1: paragraphs("Kd1 finally shows why distant opposition is crucial.", "The kings face each other with three squares between them, and just as with direct opposition, wherever Black’s king goes, we can meet it.", "Play Kd1."),
      3: paragraphs("Now we can move up one square and take the opposition.", "Play Kd2."),
      5: paragraphs("Notice that we are in exactly the same position as in the previous four attempts, but this time it is Black’s turn to move, and that detail turns the loss into a draw.", "Now, wherever Black’s king goes, we can just meet it.", "Play Ke2."),
    },
    completionText: paragraphs("Well done!", "Now you know the importance of distant opposition.", "Let’s look at another example."),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 5,
    sequenceCount: 9,
    variants: [],
  },
  {
    id: "distant-opposition-6",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 6 of 9.",
    startFen: "8/8/4p3/3k4/5P2/8/8/2K5 w - - 0 1",
    learnerSide: 'white',
    sceneRole: 'experiment',
    verify: true,
    moves: ["c1d1","d5e4","d1e2","e4f4","e2f2","f4e4","f2e2","e6e5"],
    betterMoves: {
      1: { f4f5: paragraphs('f5 is exactly right. It is the only move that keeps the draw.', 'We will come back to it in example 9.', 'First, let’s see what goes wrong with Kd1. Play Kd1.') },
    },
    coachText: {
      1: paragraphs("In this position, Black’s king is looking to snack on our pawn.", "There’s not much we can do about that, as our king is too far away.", "But let’s try to get the distant opposition again.", "Play Kd1."),
      3: paragraphs("Black goes for our pawn.", "Take the opposition.", "Play Ke2."),
      5: paragraphs("We can keep the opposition.", "Play Kf2."),
      7: paragraphs("Like before, we have the opposition, and it is Black’s turn.", "Usually that would be good, but unfortunately Black’s pawn is on the 6th rank instead of the 5th, which means Black can play a waiting move with it and hand the opposition back to us.", "Play Ke2."),
    },
    completionText: paragraphs("Once again, we reach this position, and we do not want it to be our move."),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 6,
    sequenceCount: 9,
    variants: [],
  },
  {
    id: "distant-opposition-7",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 7 of 9.",
    startFen: "8/8/4p3/8/4kP2/8/8/3K4 w - - 0 1",
    learnerSide: 'white',
    verify: true,
    expectedResult: 'loss', // tablebase: this 5-piece start is lost for White (CC-031)
    // CC-023: 1...Kxf5 keeps Black's win (example 8); 1...exf5 is the defensive mistake shown here.
    opponentMistakes: { 2: 'exf5' },
    moves: ["f4f5","e6f5","d1e2","e4f4","e2f2"],
    coachText: {
      1: paragraphs("Let’s roll back a few moves.", "Black is about to capture our pawn.", "This time, let’s try pushing the pawn.", "Black has two ways of capturing it: with the king or with the pawn.", "Play f5."),
      3: paragraphs("Black took with the pawn, so now let’s take the opposition.", "Play Ke2."),
      5: paragraphs("Great: Black’s king moved to the side, so let’s match it.", "Play Kf2."),
    },
    completionText: paragraphs("This worked out for us only because Black chose …exf5.", "We have the opposition, and Black’s pawn is on the 5th rank, so Black has no waiting move and the game is a draw.", "But Black did not have to take with the pawn.", "Let’s see what happens if Black takes with the king instead."),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 7,
    sequenceCount: 9,
    variants: [],
  },
  {
    id: "distant-opposition-8",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 8 of 9.",
    startFen: "8/8/4p3/8/4kP2/8/8/3K4 w - - 0 1",
    learnerSide: 'white',
    verify: true,
    expectedResult: 'loss', // tablebase: this 5-piece start is lost for White (CC-031)
    moves: ["f4f5","e4f5","d1e1","f5e4","e1e2","e6e5"],
    coachText: {
      1: paragraphs("Let’s play f5, just like last time.", "Play f5."),
      3: paragraphs("This time Black captured with the king, so let’s try to meet it.", "Play Ke1."),
      5: paragraphs("We can take the opposition with Ke2, but notice that Black again has the cheeky waiting move, as the pawn is on the 6th rank...", "Play Ke2."),
    },
    completionText: paragraphs("And we end up in the same position, where we do not want the move...", "Let’s go back."),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 8,
    sequenceCount: 9,
    variants: [],
  },
  {
    id: "distant-opposition-9",
    name: 'Distant Opposition',
    techniqueSummary: 'Use distant opposition to force the enemy king to give way.',
    distinctnessNote: "Distant Opposition, example 9 of 9.",
    startFen: "8/8/4p3/3k4/5P2/8/8/2K5 w - - 0 1",
    learnerSide: 'white',
    verify: true,
    expectedResult: 'draw', // tablebase: this 5-piece start draws with best play (CC-031)
    moves: ["f4f5","e6f5","c1d1","d5e5","d1e1","e5e4","e1e2","e4f4","e2f2"],
    coachText: {
      1: paragraphs("Our king is too far away to keep the pawn, so accept that it will be lost.", "Lose it in a way that helps us.", "Black’s pawn on the 6th rank gives Black a waiting move, so push the pawn to force a capture.", "Play f5."),
      3: paragraphs("Now Black’s pawn is on the 5th rank, which is good.", "Let’s take the distant opposition by playing Kd1.", "Play Kd1."),
      5: paragraphs("Now all we do is follow Black’s king and keep the distant opposition.", "Play Ke1."),
      7: paragraphs("Take the opposition.", "Play Ke2."),
      9: paragraphs("And you can see that very familiar position coming up again...", "Play Kf2."),
    },
    completionText: paragraphs("Great!", "We have reached that very familiar position.", "Notice that this time it is Black to move, and Black has no pawn move to get out of it.", "So move order is very important in these positions."),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 9,
    sequenceCount: 9,
    variants: [],
  },
];

const specs = applyFunnyPawnEndgameCopy([
  {
    id: 'rule-of-the-square-box',
    name: 'Rule of the Square',
    techniqueSummary: 'Picture the pawn’s square, watch it shrink after every push, and see an outside king lose the race.',
    distinctnessNote: 'Introduces the complete square overlay with an obviously distant king, then carries the pawn all the way to a queen.',
    startFen: 'k7/8/8/7P/8/8/8/K7 w - - 0 1',
    learnerSide: 'white',
    sequenceId: 'rule-of-the-square-box',
    sequenceIndex: 1,
    sequenceCount: 2,
    verify: true,
    expectedResult: 'win',
    moves: ['h5h6', 'a8b7', 'h6h7', 'b7c6', 'h7h8q'],
    coachText: {
      1: 'Welcome to Pawn Endgame Fundamentals.\n\nWe're White and we want to promote this pawn. The rule of the square tells us whether a king can catch a passed pawn without calculating the whole race. The highlighted squares show the box from the pawn to promotion: if the defending king can step inside it, the pawn can be caught.\n\nHis king is outside the box, so we run.\n\nPlay h6.',
      3: 'The box shrinks as the pawn advances. His king moves closer but is still outside, so it can't catch up.\n\nPlay h7.',
      5: 'The box is now only two squares wide, and his king is still outside it, so the pawn promotes safely.\n\nPlay h8=Q.',
    },
    funnyCoachText: {
      1: 'The rule of the square saves you from calculating the whole race: picture the box from the pawn to promotion. If Black’s king can step inside, it catches the pawn. Black’s king is outside, so run. He’s giving NPC chase energy. 💀\n\nPlay h6.',
      3: 'The pawn advances, so its square shrinks. Black’s king is closer, but still outside: it cannot catch you.\n\nThe king is sprinting and still losing. Embarrassing.\n\nPlay h7.',
      5: 'The box is now only two squares wide. Black’s king is still outside, so promote safely.\n\nHe missed the bus, the train and the entire pawn. It’s wraps.\n\nPlay h8=Q.',
    },
    completionText: 'Outside the square means the king can't catch the pawn. We rebuild the box after every push: as the pawn gets closer to promotion, the box shrinks with it.',
    funnyCompletionText: 'Outside the square means the king cannot catch the pawn. Rebuild the box after every push: it shrinks as the pawn advances. Black’s king missed the whole race. It’s wraps. 💀',
    variants: [
      ['7k/8/8/P7/8/8/8/7K w - - 0 1', 'mirror-files'],
      ['1k6/8/8/7P/8/8/8/K7 w - - 0 1', 'nudge-bk-1,0'],
      ['8/k7/8/7P/8/8/8/K7 w - - 0 1', 'nudge-bk-0,-1'],
    ],
  },
  {
    id: 'rule-of-the-square-double-step',
    name: 'Rule of the Square',
    techniqueSummary: 'A pawn on its starting square may move two squares at once, so build the box using one fewer move to promotion.',
    distinctnessNote: 'In this tablebase-verified position g2-g4 is the only winning first move; g2-g3 merely draws, isolating the starting double-step as the deciding tempo.',
    startFen: 'K7/8/8/8/k7/8/6P1/8 w - - 0 1',
    learnerSide: 'white',
    sequenceId: 'rule-of-the-square-box',
    sequenceIndex: 2,
    sequenceCount: 2,
    verify: true,
    expectedResult: 'win',
    moves: ['g2g4', 'a4b5', 'g4g5', 'b5c5', 'g5g6', 'c5d4', 'g6g7', 'd4e3', 'g7g8q'],
    coachText: {
      1: 'We're White, playing for the win.\n\nA pawn that hasn't moved can advance two squares on its first move, and we factor that into the box: the pawn needs one fewer move to promote than its rank suggests. The one-square push only draws here, but the double step wins.\n\nPlay g4.',
      3: 'The opening double step gained a full tempo. His king is still outside the box, so we keep running.\n\nPlay g5.',
      5: 'Each push shrinks the box again. He keeps chasing, but he still can't enter in time.\n\nPlay g6.',
      7: 'The pawn is one move from promotion, and his king remains outside the final box.\n\nPlay g7.',
      9: 'The two-square first move kept the pawn ahead for the entire race. We finish by promoting.\n\nPlay g8=Q.',
    },
    funnyCoachText: {
      1: 'This pawn has not moved yet, so g4 gets a two-square dash. That saves a whole move: g3 only draws here, but g4 wins. The pawn got a head start and is speedrunning. Play g4.',
      3: 'That double step bought a tempo, and Black’s king is still outside the square. Keep the escape route open. The king is chasing like it has one bar of Wi-Fi. Play g5.',
      5: 'Push again and the square shrinks. Black’s king is still too far away to catch the pawn. The pursuit is giving “missed the bus.” Play g6.',
      7: 'One more push and the pawn promotes. Black’s king is still outside the final square; the chase is officially in shambles. Play g7.',
      9: 'The opening double step kept the pawn ahead for the whole race. Cash in the tempo and promote to a queen. The pawn’s speedrun ends with a promotion screen. Play g8=Q.',
    },
    completionText: 'When a pawn is still on its starting square, we remember its two-square first move. We count that as one move when we build the square: the pawn may be one tempo faster than it looks.',
    funnyCompletionText: 'A pawn on its starting square can move two squares on move one. Count that as one move when building the square: it may be a full tempo faster than it looks. This pawn got a head start and never looked back. 💀',
    variants: [
      ['1K6/8/8/8/1k6/8/7P/8 w - - 0 1', 'shift-files-+1'],
      ['7K/8/8/8/7k/8/1P6/8 w - - 0 1', 'mirror-files'],
      ['K7/8/8/k7/8/8/6P1/8 w - - 0 1', 'nudge-bk-0,1'],
    ],
  },
  {
    id: 'opposition-white-to-move',
    name: 'Opposition',
    techniqueSummary: 'The opposition decides who has to give way, and the side to move changes everything.',
    distinctnessNote: 'User-supplied opposition line in which accurate defence funnels White into a final stalemate despite the advanced pawn.',
    startFen: '8/5k2/8/5K2/5P2/8/8/8 w - - 0 1',
    learnerSide: 'white',
    sequenceId: 'opposition-white-to-move',
    sequenceIndex: 1,
    sequenceCount: 2,
    verify: true,
    expectedResult: 'draw',
    terminal: 'stalemate',
    moves: ['f5g5', 'f7g7', 'f4f5', 'g7f7', 'f5f6', 'f7f8', 'g5g6', 'f8g8', 'f6f7', 'g8f8', 'g6f6'],
    coachText: {
      1: 'We have to move first, which lets him answer our king's approach and take the opposition. We begin the attempt by stepping closer.\n\nPlay Kg5.',
      3: 'We advance the pawn while the kings stay locked in their opposition battle.\n\nPlay f5.',
      5: 'We keep pushing, but notice that his king keeps meeting ours from the key file.\n\nPlay f6.',
      7: 'We bring the king forward to support the pawn. He still has the defensive opposition.\n\nPlay Kg6.',
      9: 'We push with check and force his king back in front of the pawn.\n\nPlay f7+.',
      11: 'We can't make progress without giving him a move. This final king step produces stalemate and confirms the draw.\n\nPlay Kf6.',
    },
    funnyCoachText: {
      1: 'White has to move first, so Black can answer the king’s approach and take the opposition. That means Black controls who has to give way. Start by stepping closer.\n\nBlack is about to copy your king like it’s a tutorial. 💀\n\nPlay Kg5.',
      3: 'Advance the pawn, but the kings are still facing off. Black keeps the opposition, so the pawn push does not win.\n\nThe king duel is going nowhere.\n\nPlay f5.',
      5: 'Keep pushing. Black’s king stays on the key file and keeps the opposition.\n\nThe pawn is trying its best; Black’s king is not impressed.\n\nPlay f6.',
      7: 'Bring your king forward to support the pawn. Black still has the opposition and can hold the draw.\n\nBlack’s king has been reading the defensive manual.\n\nPlay Kg6.',
      9: 'Push with check to force Black’s king back in front of the pawn.\n\nOne square forward, one king shoved back. Finally, some movement.\n\nPlay f7+.',
      11: 'White cannot make progress without giving Black a move. This last king step leaves Black with no legal moves and no check: stalemate, so it’s a draw.\n\nWe did all that walking to end in a timeout. 💀\n\nPlay Kf6.',
    },
    completionText: 'Draw. Because we moved first, he could keep answering with the opposition. The final position is stalemate: his king isn't in check but has no legal move.',
    funnyCompletionText: 'It’s a draw. White moved first, so Black kept the opposition. The finish is stalemate: Black is not in check but has no legal moves.\n\nAll that king-walking just to get timed out. 💀',
    variants: [],
  },
  {
    id: 'opposition-black-to-move',
    name: 'Opposition',
    techniqueSummary: 'The opposition decides who has to give way, and the side to move changes everything.',
    distinctnessNote: 'The same kings and pawn as the White-to-move example, but Black is to move and must give up the opposition. The learner plays White; Black’s replies are the tablebase’s longest defence, and every tablebase-winning White move is accepted.',
    startFen: '8/5k2/8/5K2/5P2/8/8/8 b - - 0 1',
    learnerSide: 'white',
    verify: true,
    expectedResult: 'win',
    moves: ['f7e7', 'f5g6', 'e7e6', 'f4f5', 'e6e7', 'g6g7'],
    // Syzygy evidence (lichess tablebase, DTM): the start position is a loss for Black (DTM -28);
    // Ke7/Kg7/Kg8 all resist longest (DTM 27), Ke7 chosen; after 1...Ke7 White wins with Kg6 (DTM 26),
    // Ke5 or Kg5 (DTM 30) while Ke4/Kg4 draw; after 2...Ke6 (all six Black moves tie at DTM 25) White
    // wins with f5+ (DTM 24) or Kg5 (DTM 30), every other move draws; after 3...Ke7 (ties Kd7 at DTM 23)
    // White wins with Kg7 or f6+ (DTM 22), every other move draws; the final position after 4.Kg7 is a
    // loss for Black (DTM -22).
    acceptedMoves: { 2: ['f5g6', 'f5e5', 'f5g5'], 4: ['f4f5', 'g6g5'], 6: ['g6g7', 'f5f6'] },
    coachText: {
      2: paragraphs('Same kings, same pawn, but this time Black has to move first.', 'Black is forced to step out of the opposition, and that one detail lets us win instead of draw.', 'The key: wherever Black’s king goes, ours goes the other way. Black went to e7, so we go to g6.', 'Play Kg6.'),
      4: paragraphs('Black’s king takes the opposition on e6, but it is too late: our king is already on the sixth rank, in front of the pawn, so the pawn can advance with check.', 'Play f5+.'),
      6: paragraphs('The check has driven Black’s king back to e7.', 'Now we can roll out the red carpet for the pawn.', 'Kg7 guards f6, f7 and f8, all three squares the pawn needs to promote.', 'Play Kg7.'),
    },
    completionText: paragraphs('Well done! Our pawn can easily promote.', 'With White to move, Black could hold the draw. With Black to move, Black had to give way, our king reached the sixth rank in front of the pawn, and the pawn walked through.', 'Now you know how crucial the opposition is in endgames.'),
    funnyCoachText: {
      2: paragraphs('Same kings, same pawn, but Black has to move first this time. That tiny turn-order switch changes the result: Black must give up the opposition, so we can win.', 'Black goes to e7, so our king heads the other way to g6. Opposition is basically king chess chicken, and Black blinked first. 💀', 'Play Kg6.'),
      4: paragraphs('Black takes the opposition on e6, but our king already reached the sixth rank in front of the pawn. So f5 comes with check and keeps the win.', 'The pawn has entered its “main character” era. Play f5+.'),
      6: paragraphs('The check sends Black’s king back to e7. Kg7 protects f6, f7, and f8: every square the pawn needs to promote.', 'Our king has finally clocked in. Play Kg7.'),
    },
    funnyCompletionText: paragraphs('The move order flipped the result. With White to move, Black could hold the draw; with Black to move, Black had to give way. Our king reached the sixth rank in front of the pawn, and the pawn promoted.', 'Remember: in king and pawn endings, whose turn it is can decide the whole plot. 💀'),
    sequenceId: 'opposition-white-to-move',
    sequenceIndex: 2,
    sequenceCount: 2,
    variants: [],
  },
  ...distantOppositionExamples,
  ...breakthroughExamples,
  ...creatingPassedPawnScenes.map((scene) => ({ ...scene, gate: true })),
  ...promotingPassedPawnScenes.map((scene) => ({ ...scene, gate: true })),
  ...pawnRaceScenes.map((scene) => ({ ...scene, gate: true })),
]);

function buildLine(spec) {
  const legality = validateGeneratedPosition(spec.startFen);
  if (!legality.valid) throw new Error(`${spec.id}: illegal starting position (${legality.reasons.join(', ')})`);

  const learnerSide = spec.learnerSide;
  const game = new Chess(spec.startFen);
  const mainLine = spec.moves.map((uci, index) => {
    if (game.isGameOver()) throw new Error(`${spec.id}: line continues after the game ended`);
    const fenBefore = game.fen();
    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!move) throw new Error(`${spec.id}: illegal move ${uci}`);
    const ply = index + 1;
    const mover = move.color === 'w' ? 'white' : 'black';
    return {
      ply,
      mover,
      moveSan: move.san,
      moveUci: uci,
      fenBefore,
      fenAfter: game.fen(),
      ...(mover === learnerSide ? {
        acceptedMoves: spec.acceptedMoves?.[ply] ?? [uci],
        coachText: spec.coachText[ply],
        ...(spec.funnyCoachText?.[ply] ? { funnyCoachText: spec.funnyCoachText[ply] } : {}),
        ...(spec.refutations?.[ply] ? { refutations: spec.refutations[ply] } : {}),
        ...(spec.betterMoves?.[ply] ? { betterMoves: spec.betterMoves[ply] } : {}),
      } : {}),
    };
  });

  if (spec.terminal === 'stalemate' && !game.isStalemate()) {
    throw new Error(`${spec.id}: supplied line does not finish in stalemate`);
  }

  return {
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    sideToMove: learnerSide,
    expectedResult: spec.expectedResult,
    mainLine,
    planCheckpoints: [],
    ...(spec.completionText ? { completionText: spec.completionText } : {}),
    ...(spec.funnyCompletionText ? { funnyCompletionText: spec.funnyCompletionText } : {}),
    ...(spec.sequenceId ? {
      sequenceId: spec.sequenceId,
      sequenceIndex: spec.sequenceIndex,
      sequenceCount: spec.sequenceCount,
    } : {}),
    ...(spec.sceneRole ? { sceneRole: spec.sceneRole } : {}),
    ...(spec.opponentMistakes ? { opponentMistakes: spec.opponentMistakes } : {}),
    variants: spec.variants.map(([fen, transform], index) => ({
      id: `${spec.id}-variant-${index + 1}`,
      fen,
      sideToMove: learnerSide,
      expectedResult: spec.expectedResult,
      transform,
    })),
  };
}

// Only the first member of a sequence is a row on the course page; the rest
// are reached through "Continue" on the Learn page.
const learnLineSpecs = specs.filter((spec) => !spec.sequenceIndex || spec.sequenceIndex === 1);

const course = {
  id: 'pawn-endgame-fundamentals',
  trackId: 'pawn-endgame-fundamentals',
  title: 'Pawn Endgame Fundamentals',
  description: 'Judge pawn races, win with your king, and promote a passed pawn. This decides more of your games than your opening prep ever will.',
  learnLineIds: learnLineSpecs.map((spec) => spec.id),
  lines: specs.map((spec) => (spec.gate ? buildSequenceLine(spec) : buildLine(spec))),
};

// Every gated scene's claims are checked against the tablebase before
// anything is written; one false claim fails the whole build.
// `verify` gates a hand-written buildLine scene without switching it to buildSequenceLine.
const pairs = specs.map((spec, index) => ({ spec, line: course.lines[index] }));
await verifyScenes(pairs.filter(({ spec }) => spec.gate || spec.verify));
// skipGate scenes start from an 8+ piece position, beyond the tablebase; only
// their <=7-piece tail is checked, and expectedResult is taken on trust
// except for the explicit UNSETTLED_SCENES allowlist.
const skipGatePairs = pairs.filter(({ spec }) => spec.skipGate);
requireExpectedResults(skipGatePairs, { unsettled: UNSETTLED_SCENES });
await verifySceneTails(skipGatePairs);
saveTbCache();

applyFunnyCopy('pawn-endgame-fundamentals', course);
writeCourseJson('content/courses/pawn-endgame-fundamentals.json', course);
process.stdout.write(`wrote ${course.lines.length} Pawn Endgame Fundamentals lines (${course.learnLineIds.length} course rows)\n`);
