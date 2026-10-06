#!/usr/bin/env node

// Deterministic Pawn Endgame Fundamentals course builder. The first two
// positions were previously verified against the local Syzygy tablebase in
// build-square-of-the-pawn.mjs; later user-supplied PGNs are replayed move by
// move and checked for their claimed terminal result before being written.

import { Chess } from 'chess.js';
import { writeCourseJson } from './output.mjs';
import { validateGeneratedPosition } from './lib/positionLegality.mjs';
import { buildSequenceLine } from './lib/buildSequenceLine.mjs';
import { verifyScenes } from './lib/verifyLesson.mjs';
import { saveTbCache } from './lib/tablebase.mjs';
import { creatingPassedPawnScenes } from './lessons/creating-a-passed-pawn.mjs';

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
    moves: ['b3b4', 'a5b4', 'a4a5', 'd7c7', 'g4g5', 'f6g5', 'f4g5', 'h6g5', 'h4g5', 'b4b3', 'e4d3', 'c7d7', 'g5g6', 'f7g6', 'f5g6'],
    coachText: {
      1: paragraphs("Black’s king looks active enough to hold everything.", "Capablanca wins by creating passed-pawn threats on both wings.", "Start on the queenside. b4 forces Black to decide what happens to the a- and c-pawns.", "If Black captures with the c-pawn instead, White can take on d4 and use the kingside break.", "Play b4."),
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
    expectedResult: 'win',
    moves: ["e1d2","d5d4","d2e2","d4e4"],
    coachText: {
      1: paragraphs("Distant Opposition is when the kings are facing each other and there is either 3 or 5 squares between them.", "If it was Blacks move we could meet them wherever they went and give Opposition forcing a draw.", "But here it is our move and we have 5 options.", "Lets try Kd2", "Play Kd2."),
      3: paragraphs("Black gives Opposition which means we are going to lose.", "Whichever way we go Black will go the other way and roll out the red carpet for their pawn.", "Lets try avoid reaching this position.", "Play Ke2."),
    },
    completionText: paragraphs("Lets try a different move this time."),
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
    expectedResult: 'win',
    moves: ["e1e2","d5e4"],
    coachText: {
      1: paragraphs("Lets see what happens if we try Ke2", "Play Ke2."),
    },
    completionText: paragraphs("Whoops.", "We were trying to avoid Black giving us Opposition.", "That won't work.", "Let's try another move."),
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
    expectedResult: 'win',
    moves: ["e1f1","d5d4","f1e2","d4e4"],
    coachText: {
      1: paragraphs("Let's try Kf1.", "If Black’s king steps forward, we can take the opposition by moving our king up the file, which would be great for us.", "Play Kf1."),
      3: paragraphs("Unfortunately Black has a better move: the king goes to d4.", "If we go to f2, Black’s king heads for d3 and rolls out the red carpet for the pawn.", "If we go to e2 instead, the same problem appears.", "Play Ke2."),
    },
    completionText: paragraphs("Once again we are put into Opposition...", "2 more tries left."),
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
    expectedResult: 'win',
    moves: ["e1f2","d5d4","f2e2","d4e4"],
    coachText: {
      1: paragraphs("Let's try Kf2 this time.", "Play Kf2."),
      3: paragraphs("This here is Diagonal Opposition.", "So again we are in trouble.", "Play Ke2."),
    },
    completionText: paragraphs("Back here again...", "lets try the last option."),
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
    expectedResult: 'win',
    moves: ["e1d1","d5d4","d1d2","d4e4","d2e2"],
    coachText: {
      1: paragraphs("Kd1 finally shows why Distant Opposition is crucial.", "You can see both kings are facing each other with 3 squares apart, same as Direct Opposition, wherever the king goes we can meet them.", "Play Kd1."),
      3: paragraphs("Now we can move up 1 square and give black opposition.", "Play Kd2."),
      5: paragraphs("Notice now we are in the exact same position as the previous 4 attempts but this time its Blacks turn to move, this detail turns the loss into a draw.", "Now wherever Black goes we can just meet them.", "Play Ke2."),
    },
    completionText: paragraphs("Well Done!", "Now you know the importance of Distant Opposition.", "Lets look at another example."),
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
    expectedResult: 'win',
    moves: ["c1d1","d5e4","d1e2","e4f4","e2f2","f4e4","f2e2","e6e5"],
    coachText: {
      1: paragraphs("In this position we can see the Black king is looking to snack on our pawn.", "There's not much we can do here as our King is too far away.", "But let's try getting the Distant Opposition again.", "Play Kd1."),
      3: paragraphs("Black goes for our pawn.", "Give Opposition.", "Play Ke2."),
      5: paragraphs("We can maintain Opposition.", "Play Kf2."),
      7: paragraphs("Now you can see like before we have opposition and its Blacks turn.", "Usually that would be good but unfortunately Blacks pawn is on the 6th rank instead of the 5th which means they can play a waiting move and give the Opposition back to us.", "Play Ke2."),
    },
    completionText: paragraphs("Once again we reach this position and we do not want it to be our move."),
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
    expectedResult: 'win',
    moves: ["f4f5","e6f5","d1e2","e4f4","e2f2"],
    coachText: {
      1: paragraphs("Let's roll back a few moves.", "Black is about to capture our pawn.", "This time let's try push the pawn.", "Black has 2 ways of capturing, either with the King or Pawn.", "Play f5."),
      3: paragraphs("Black took with the pawn, now let's give Opposition.", "Play Ke2."),
      5: paragraphs("Great they moved to the side so lets match them.", "Play Kf2."),
    },
    completionText: paragraphs("This worked out well for us.", "We have gave black Opposition and the pawn is on the 5th rank so they don't have the cheeky waiting move and the game is a draw.", "But if you remember black did not have to take with the pawn.", "Let's see what happens if they took with the King instead."),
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
    expectedResult: 'win',
    moves: ["f4f5","e4f5","d1e1","f5e4","e1e2","e6e5"],
    coachText: {
      1: paragraphs("Lets play f5 just like last time", "Play f5."),
      3: paragraphs("This time they captured with the King, lets try meet the King.", "Play Ke1."),
      5: paragraphs("We can get Opposition with Ke2, but notice again Black has the cheeky waiting move as the pawn is on the 6th rank...", "Play Ke2."),
    },
    completionText: paragraphs("And we end up in the same position where we do not want the move...", "Let's go back."),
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
    expectedResult: 'win',
    moves: ["f4f5","e6f5","c1d1","d5e5","d1e1","e5e4","e1e2","e4f4","e2f2"],
    coachText: {
      1: paragraphs("Our king is too far away to keep the pawn, so accept that it will be lost.", "Lose it in a way that helps us.", "Black’s pawn on the 6th rank gives Black a waiting move, so push the pawn to force a capture.", "Play f5."),
      3: paragraphs("Now their pawn is on the 5th rank which is good.", "Lets get Distant Opposition by playing Kd1", "Play Kd1."),
      5: paragraphs("Now all we do is follow their King and maintain Distant Opposition.", "Play Ke1."),
      7: paragraphs("Give Opposition", "Play Ke2."),
      9: paragraphs("And you can see that very familiar position is coming up again...", "Play Kf2."),
    },
    completionText: paragraphs("Great!", "We have reached that very familiar position.", "Notice this time it's Black to move and they have no pawn push to get out of it.", "So move order is very important in these positions."),
    sequenceId: 'distant-opposition-1',
    sequenceIndex: 9,
    sequenceCount: 9,
    variants: [],
  },
];

// Promoting a Passed Pawn: eight examples, one row on the course page.
const promotingPassedPawnExamples = [
  {
    id: "promoting-a-passed-pawn-1",
    name: 'Promoting a Passed Pawn',
    techniqueSummary: 'Turn a passed pawn into a new queen by knowing when to run, when to escort it, and when promotion needs a tactical idea.',
    distinctnessNote: "The Rule of the Square: the king is outside the pawn’s square, so the pawn runs alone.",
    startFen: "8/8/2k5/8/7P/8/8/K7 w - - 0 1",
    learnerSide: 'white',
    expectedResult: 'win',
    moves: ["h4h5","c6d5","h5h6","d5e6","h6h7","e6f7","h7h8q"],
    coachText: {
      1: paragraphs("Can Black’s king catch the h-pawn?", "Imagine a square running from the pawn to h8 and reaching toward Black’s king.", "Black’s king is outside it, so it cannot get in time.", "The pawn does not need an escort. Play h5."),
      3: paragraphs("Your king is irrelevant to this race.", "Keep running.", "Play h6."),
      5: paragraphs("The square is shrinking, and Black is still outside it.", "Play h7."),
      7: paragraphs("The pawn promotes without any help.", "Play h8=Q."),
    },
    completionText: paragraphs("The pawn promoted without any help.", "The Rule of the Square told you the answer before the first move.", "If the defending king cannot enter the pawn’s square in time, push the passer immediately."),
    sequenceId: 'promoting-a-passed-pawn-1',
    sequenceIndex: 1,
    sequenceCount: 8,
    variants: [],
  },
  {
    id: "promoting-a-passed-pawn-2",
    name: 'Promoting a Passed Pawn',
    techniqueSummary: 'Turn a passed pawn into a new queen by knowing when to run, when to escort it, and when promotion needs a tactical idea.',
    distinctnessNote: "King first, pawn second: the king takes the key squares before the pawn advances.",
    startFen: "4k3/8/8/5K2/4P3/8/8/8 w - - 0 1",
    learnerSide: 'white',
    expectedResult: 'win',
    moves: ["f5e6","e8d8","e6f7","d8d7","e4e5","d7d8","e5e6","d8c7","e6e7","c7d7","e7e8q"],
    coachText: {
      1: paragraphs("This pawn cannot simply run to e8, because Black’s king is close enough to blockade it.", "Key squares are the squares in front of the pawn that the defending king must not occupy.", "Your king has to reach them first. Play Ke6."),
      3: paragraphs("Black’s king is being pushed back.", "Keep your king in front of the pawn. Play Kf7."),
      5: paragraphs("The king has done the hard work, so the pawn can follow.", "Play e5."),
      7: paragraphs("Keep the pawn moving behind your king.", "Play e6."),
      9: paragraphs("The pawn is on the seventh rank with its king support.", "Play e7."),
      11: paragraphs("Promotion comes with check, because the new queen attacks the black king on d7.", "Play e8=Q+."),
    },
    completionText: paragraphs("King first, pawn second.", "When the defender can blockade your passer, the attacking king must take the key squares and clear the promotion route.", "Do not rush the pawn past its king."),
    sequenceId: 'promoting-a-passed-pawn-1',
    sequenceIndex: 2,
    sequenceCount: 8,
    variants: [],
  },
  {
    id: "promoting-a-passed-pawn-3",
    name: 'Promoting a Passed Pawn',
    techniqueSummary: 'Turn a passed pawn into a new queen by knowing when to run, when to escort it, and when promotion needs a tactical idea.',
    distinctnessNote: "The knight-pawn corner: the obvious king move allows a stalemate trick, so the king must approach from h6.",
    startFen: "6k1/8/6K1/6P1/8/8/8/8 w - - 0 1",
    learnerSide: 'white',
    expectedResult: 'win',
    moves: ["g6h6","g8h8","g5g6","h8g8","g6g7","g8f7","h6h7","f7f6","g7g8q"],
    coachText: {
      1: paragraphs("This is not an ordinary king-and-pawn ending.", "With a g-pawn and the defending king near the corner, stalemate tricks appear.", "Approach with the king on h6, not toward the centre. Play Kh6."),
      3: paragraphs("The pawn reaches g6 while Black’s king is still in the corner.", "Play g6."),
      5: paragraphs("The pawn reaches the seventh rank without giving check.", "That matters, because Black is forced away instead of sitting in front of the pawn.", "Play g7."),
      7: paragraphs("Bring your king to h7 to support the promotion.", "Play Kh7."),
      9: paragraphs("The pawn is ready to promote.", "Play g8=Q."),
    },
    completionText: paragraphs("Precision matters near the corner.", "The g-pawn was winning, but White had to avoid a stalemate trap and make sure the pawn reached the seventh rank in the right circumstances.", "Knight pawns have corner tricks. When a b- or g-pawn is close to promotion, do not rely blindly on the normal king-and-pawn rules."),
    sequenceId: 'promoting-a-passed-pawn-1',
    sequenceIndex: 3,
    sequenceCount: 8,
    variants: [],
  },
  {
    id: "promoting-a-passed-pawn-4",
    name: 'Promoting a Passed Pawn',
    techniqueSummary: 'Turn a passed pawn into a new queen by knowing when to run, when to escort it, and when promotion needs a tactical idea.',
    distinctnessNote: "The rook-pawn exception: even a pawn on the seventh rank cannot promote if the defending king holds the corner.",
    startFen: "k7/8/K7/P7/8/8/8/8 b - - 0 1",
    learnerSide: 'black',
    expectedResult: 'draw',
    moves: ["a8b8","a6b6","b8a8","a5a6","a8b8","a6a7","b8a8"],
    coachText: {
      1: paragraphs("White has an extra passed pawn and an advanced king, but it is a rook pawn.", "Its promotion square is a8, so do not wander away from the corner.", "Stay beside the corner. Play Kb8."),
      3: paragraphs("The king returns to the corner, which is the only square that matters.", "Play Ka8."),
      5: paragraphs("White’s pawn is advancing, but it cannot be forced through while you hold the corner.", "Play Kb8."),
      7: paragraphs("The king stays in the corner.", "Play Ka8."),
    },
    completionText: paragraphs("White cannot force the pawn through.", "The black king reaches the corner and stays there. White’s king cannot drive it away, because there is no room on the other side of an a-pawn.", "An a- or h-pawn behaves differently from central pawns. If the defending king reaches the promotion corner, king and rook pawn against king is usually a draw."),
    sequenceId: 'promoting-a-passed-pawn-1',
    sequenceIndex: 4,
    sequenceCount: 8,
    variants: [],
  },
  {
    id: "promoting-a-passed-pawn-5",
    name: 'Promoting a Passed Pawn',
    techniqueSummary: 'Turn a passed pawn into a new queen by knowing when to run, when to escort it, and when promotion needs a tactical idea.',
    distinctnessNote: "Two connected passers on the sixth rank overload a rook: it cannot stop both promotion threats.",
    startFen: "r5k1/8/3PP3/8/8/8/8/6K1 w - - 0 1",
    learnerSide: 'white',
    expectedResult: 'win',
    moves: ["d6d7","a8d8","e6e7","d8d7","e7e8q","g8h7","e8d7"],
    coachText: {
      1: paragraphs("A rook is worth more than two pawns, until the pawns get this far.", "Both passers are on the sixth rank.", "Push the d-pawn to the seventh rank, so the rook has to stop it. Play d7."),
      3: paragraphs("Now the rook has two promotion threats to handle.", "It cannot stop both the d-pawn and the e-pawn.", "Play e7."),
      5: paragraphs("The other pawn promotes immediately.", "Play e8=Q+."),
      7: paragraphs("The new queen takes on d7 with check.", "Play Qxd7+."),
    },
    completionText: paragraphs("The rook could stop one pawn, not both.", "Two connected passed pawns on the sixth rank can overwhelm a lone rook, because sacrificing the rook for one lets the other promote.", "Keep connected passers working together."),
    sequenceId: 'promoting-a-passed-pawn-1',
    sequenceIndex: 5,
    sequenceCount: 8,
    variants: [],
  },
  {
    id: "promoting-a-passed-pawn-6",
    name: 'Promoting a Passed Pawn',
    techniqueSummary: 'Turn a passed pawn into a new queen by knowing when to run, when to escort it, and when promotion needs a tactical idea.',
    distinctnessNote: "Tarrasch’s rule: the rook supports the passer from behind, then the king removes the blockading rook.",
    startFen: "3r4/7k/3P4/8/2K5/8/8/R7 w - - 0 1",
    learnerSide: 'white',
    expectedResult: 'win',
    moves: ["a1d1","h7h6","d6d7","h6h5","c4c5","h5g4","c5c6","g4f5","c6c7","d8f8","d7d8q","f8d8","c7d8"],
    coachText: {
      1: paragraphs("Black’s rook sits directly in front of your passed pawn.", "Your rook belongs behind the pawn. This is Tarrasch’s rule.", "Play Rd1."),
      3: paragraphs("The pawn reaches the seventh rank and traps Black’s rook on d8.", "Play d7."),
      5: paragraphs("The pawn cannot promote while the rook blockades d8.", "Bring your king toward the rook. Play Kc5."),
      7: paragraphs("Keep the king moving toward the blockade. Play Kc6."),
      9: paragraphs("The king is close enough to force the rook away from the promotion square.", "Play Kc7."),
      11: paragraphs("Promote the pawn.", "Play d8=Q."),
      13: paragraphs("Black’s rook has taken the new queen, so recapture with the king.", "Play Kxd8."),
    },
    completionText: paragraphs("The pawn did not promote by itself. The whole team promoted it.", "The rook supported from behind, the pawn tied down the defender, and the king marched up to remove the blockade.", "Rooks usually belong behind passed pawns."),
    sequenceId: 'promoting-a-passed-pawn-1',
    sequenceIndex: 6,
    sequenceCount: 8,
    variants: [],
  },
  {
    id: "promoting-a-passed-pawn-7",
    name: 'Promoting a Passed Pawn',
    techniqueSummary: 'Turn a passed pawn into a new queen by knowing when to run, when to escort it, and when promotion needs a tactical idea.',
    distinctnessNote: "A promotion race won with check: the first queen arrives with tempo, so Black cannot queen.",
    startFen: "8/8/8/P7/6p1/5k2/8/1K6 w - - 0 1",
    learnerSide: 'white',
    expectedResult: 'win',
    moves: ["a5a6","g4g3","a6a7","g3g2","a7a8q","f3f2","a8a7"],
    coachText: {
      1: paragraphs("Both sides are about to run.", "Your king is too far away to catch the g-pawn, so count the race instead.", "Your a-pawn has the tempo. Play a6."),
      3: paragraphs("Keep running. Play a7."),
      5: paragraphs("Promote with check. This is the point.", "The king must answer the check before Black can push its pawn.", "Play a8=Q+."),
      7: paragraphs("Keep using checks. The new queen gains the tempi needed to deal with the g-pawn.", "Play Qa7+."),
    },
    completionText: paragraphs("Promotion races are not just about who queens first.", "Ask what the promotion move does. A promotion with check changes the race, because the opponent must respond before pushing its pawn.", "Calculate one move beyond promotion."),
    sequenceId: 'promoting-a-passed-pawn-1',
    sequenceIndex: 7,
    sequenceCount: 8,
    variants: [],
  },
  {
    id: "promoting-a-passed-pawn-8",
    name: 'Promoting a Passed Pawn',
    techniqueSummary: 'Turn a passed pawn into a new queen by knowing when to run, when to escort it, and when promotion needs a tactical idea.',
    distinctnessNote: "The Saavedra position: the pawn promotes to a rook, because a queen runs into a stalemate trick.",
    startFen: "8/8/1KP5/3r4/8/8/8/k7 w - - 0 1",
    learnerSide: 'white',
    expectedResult: 'win',
    moves: ["c6c7","d5d6","b6b5","d6d5","b5b4","d5d4","b4b3","d4d3","b3c2","d3d4","c7c8r","d4a4","c2b3"],
    acceptedMoves: {"11":["c7c8r"]},
    refutations: {
      11: {
        c7c8q: paragraphs("Queen is the natural choice, and it draws.", "Black has ...Rc4+! If White captures the rook with Qxc4, Black has no legal move: stalemate.", "You need a promotion piece that avoids that stalemate trick while creating a new threat."),
      },
    },
    coachText: {
      1: paragraphs("Your c-pawn is two steps from promotion, but Black’s rook checks your king from the side.", "Escort the pawn through the checks. Play c7."),
      3: paragraphs("Do not hide randomly from the checks.", "Your king follows a precise route toward c2. Play Kb5."),
      5: paragraphs("Keep following the route. Play Kb4."),
      7: paragraphs("Play Kb3."),
      9: paragraphs("This is the key king move.", "The king reaches the c-file, where it stays close enough to support the pawn. Play Kc2."),
      11: paragraphs("Now comes the famous decision.", "Your pawn can promote, but the piece matters.", "A queen here allows a stalemate trick, so promote to a rook. Play c8=R."),
      13: paragraphs("The rook has moved, so attack it with your king.", "Play Kb3."),
    },
    completionText: paragraphs("You promoted, but not to a queen.", "In the Saavedra position, promoting to a queen runs into a stalemate trick, while the rook keeps the win.", "Promotion is a chess move, not a reward screen. Calculate the position after the new piece appears."),
    sequenceId: 'promoting-a-passed-pawn-1',
    sequenceIndex: 8,
    sequenceCount: 8,
    variants: [],
  },
];

const specs = [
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
    expectedResult: 'win',
    moves: ['h5h6', 'a8b7', 'h6h7', 'b7c6', 'h7h8q'],
    coachText: {
      1: 'Welcome to Pawn Endgame Fundamentals. The rule of the square tells you whether a king can catch a passed pawn without calculating the whole race. Gold shows the box from the pawn to promotion. If the defending king can step inside it, the pawn can be caught. Black’s king is outside, so run. Play h6.',
      3: 'The gold box shrinks as the pawn advances. Black’s king moves closer but is still outside, so it cannot catch up. Play h7.',
      5: 'The box is now only two squares wide. Black’s king is still outside it, so the pawn promotes safely. Play h8=Q.',
    },
    completionText: 'Outside the square means the king cannot catch the pawn. Rebuild the box after every push: as the pawn gets closer to promotion, the box shrinks with it.',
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
    expectedResult: 'win',
    moves: ['g2g4', 'a4b5', 'g4g5', 'b5c5', 'g5g6', 'c5d4', 'g6g7', 'd4e3', 'g7g8q'],
    coachText: {
      1: 'A pawn that has not moved can advance two squares on its first move. Factor that into the box: the pawn needs one fewer move to promote than its rank suggests. The one-square push only draws here, but the double step wins. Play g4.',
      3: 'The opening double step gained a full tempo. Black’s king is still outside the gold box, so keep running. Play g5.',
      5: 'Each push shrinks the box again. Black keeps chasing, but it still cannot enter in time. Play g6.',
      7: 'The pawn is one move from promotion and the king remains outside the final box. Play g7.',
      9: 'The two-square first move kept the pawn ahead for the entire race. Finish the lesson by promoting. Play g8=Q.',
    },
    completionText: 'When a pawn is still on its starting square, remember its two-square first move. Count that as one move when you build the square—the pawn may be one tempo faster than it looks.',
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
    expectedResult: 'draw',
    terminal: 'stalemate',
    moves: ['f5g5', 'f7g7', 'f4f5', 'g7f7', 'f5f6', 'f7f8', 'g5g6', 'f8g8', 'f6f7', 'g8f8', 'g6f6'],
    coachText: {
      1: 'White has to move first, allowing Black to answer the king’s approach and take the opposition. Begin the attempt by stepping closer. Play Kg5.',
      3: 'Advance the pawn while the kings remain locked in their opposition battle. Play f5.',
      5: 'Keep pushing, but notice that Black’s king continues to meet White’s king from the key file. Play f6.',
      7: 'Bring the king forward to support the pawn. Black still has the defensive opposition. Play Kg6.',
      9: 'Push with check and force Black back in front of the pawn. Play f7+.',
      11: 'White cannot make progress without giving Black a move. This final king step produces stalemate and confirms the draw. Play Kf6.',
    },
    completionText: 'Draw. Because White moved first, Black could keep answering with the opposition. The final position is stalemate: Black is not in check but has no legal move.',
    variants: [],
  },
  {
    id: 'opposition-black-to-move',
    name: 'Opposition',
    techniqueSummary: 'The opposition decides who has to give way, and the side to move changes everything.',
    distinctnessNote: 'The same kings and pawn as the White-to-move example, but Black is to move. Every Black king move loses, so the lesson is the contrast with the draw.',
    startFen: '8/5k2/8/5K2/5P2/8/8/8 b - - 0 1',
    learnerSide: 'black',
    expectedResult: 'win',
    moves: ['f7e7', 'f5g6', 'e7e6', 'f4f5', 'e6e7', 'g6g7'],
    // Every Black move loses here; Ke7, Kg7 and Kg8 resist longest (tablebase DTM 27).
    acceptedMoves: { 1: ['f7e7', 'f7g7', 'f7g8'] },
    coachText: {
      1: paragraphs('This is the same position as the White-to-move example, but now Black is to move.', 'Every king move loses here, so the aim is to resist as long as possible.', 'Ke7 is one of the most stubborn choices.', 'Play Ke7.'),
      3: paragraphs('White’s king has come to g6, so the kings now face each other on the sixth rank.', 'Black’s king takes the opposition on e6, with one square between the kings.', 'Play Ke6.'),
      5: paragraphs('White has pushed f5 with check.', 'Black cannot stay on e6, so the king steps back to e7.', 'Play Ke7.'),
    },
    completionText: paragraphs('Same kings, same pawn, opposite result.', 'With White to move, the kings hold a draw.', 'With Black to move, White keeps the opposition and wins.'),
    sequenceId: 'opposition-white-to-move',
    sequenceIndex: 2,
    sequenceCount: 2,
    variants: [],
  },
  ...distantOppositionExamples,
  ...breakthroughExamples,
  ...creatingPassedPawnScenes.map((scene) => ({ ...scene, gate: true })),
  ...promotingPassedPawnExamples,
];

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
        ...(spec.refutations?.[ply] ? { refutations: spec.refutations[ply] } : {}),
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
    ...(spec.sequenceId ? {
      sequenceId: spec.sequenceId,
      sequenceIndex: spec.sequenceIndex,
      sequenceCount: spec.sequenceCount,
    } : {}),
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
  trackId: 'pawn-endgames',
  title: 'Pawn Endgame Fundamentals',
  description: 'The core rules for judging pawn races, winning with the king, and promoting a passed pawn.',
  learnLineIds: learnLineSpecs.map((spec) => spec.id),
  lines: specs.map((spec) => (spec.gate ? buildSequenceLine(spec) : buildLine(spec))),
};

// Every gated scene's claims are checked against the tablebase before
// anything is written; one false claim fails the whole build.
await verifyScenes(specs
  .map((spec, index) => ({ spec, line: course.lines[index] }))
  .filter(({ spec }) => spec.gate));
saveTbCache();

writeCourseJson('static/courses/pawn-endgame-fundamentals.json', course);
process.stdout.write(`wrote ${course.lines.length} Pawn Endgame Fundamentals lines (${course.learnLineIds.length} course rows)\n`);
