// Promoting a Passed Pawn: when should the passer advance, and when should
// the king improve first? Built on the Distant Opposition model.
//
// Every position is from a master game (PGN Mentor collections) or a
// one-square change of one, and every claim is checked by
// scripts/courses/lib/verifyLesson.mjs at build time. Where a game ended by
// resignation, the line continues with tablebase-verified play and the copy
// says so.
//
// Anchor: Kupreichik–Smyslov, USSR Championship 1976. e5 draws (Black's king
// goes to f5 and White's king cannot use e4); Ke3 is the only winning move;
// after ...Kg4 the same push wins, and Kd4 is again the only winning move.
//
// Overlay colours: green = the move, blue = support or control, red = threat
// or target, yellow = a square to watch.

const paragraphs = (...sentences) => sentences.join('\n\n');

const SUMMARY = 'Learn when a passed pawn should advance, and when your king must improve first.';
const ANCHOR = '8/8/8/6k1/4P2p/5K2/6P1/8 w - - 1 91';

export const promotingPassedPawnScenes = [
  {
    id: 'promoting-passed-pawn-1',
    sceneRole: 'experiment',
    distinctnessNote: 'Experiment: e5 in Kupreichik–Smyslov lets Black’s king attack the pawn before White’s king can support it.',
    startFen: ANCHOR,
    moves: ['e4e5', 'g5f5', 'f3e3', 'f5e5'],
    betterMoves: {
      1: {
        f3e3: paragraphs('Ke3 is exactly right: it is the only move that keeps the win.', 'We will play it in the next example.', 'First, test e5 and see what goes wrong. Play e5.'),
      },
    },
    coachText: {
      1: paragraphs('This position is from Kupreichik against Smyslov, USSR Championship 1976. You are White.', 'You have a passed e-pawn, and the obvious move is to push it.', 'Test that idea first.', 'Play e5.'),
      3: paragraphs('Black’s king stepped to f5 and attacks your pawn.', 'Your king cannot come to e4 to defend it, because e4 is next to Black’s king.', 'Bring the king closer anyway and see what happens.', 'Play Ke3.'),
    },
    funnyCoachText: {
      1: paragraphs('This is Kupreichik–Smyslov, USSR Championship 1976. You’re White, with a passed e-pawn: no Black pawn can block or capture it.', 'The obvious move is to push. So naturally, we’re testing whether that obvious move is actually good.', 'Spoiler: the pawn is about to get humbled.', 'Play e5.'),
      3: paragraphs('Black’s king went to f5 and attacks your pawn. Your king cannot defend it from e4, because that square is next to Black’s king.', 'The pawn push let Black’s king get there first. Now watch the disaster unfold.', 'Play Ke3.'),
    },
    visuals: {
      1: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }], note: 'Green is the push we are testing.' },
      3: { arrows: [{ from: 'f5', to: 'e5', color: 'red' }], squares: [{ square: 'e4', color: 'yellow' }], note: 'Red shows Black’s king attacking the pawn. Yellow is e4, where your king is not allowed to go.' },
    },
    completionText: paragraphs('The pawn falls, and the win is gone.', 'Pushing let Black’s king attack the pawn before your king could support it.'),
    funnyCompletionText: paragraphs('The pawn falls and the win rage-quits. 💀', 'Pushing let Black’s king attack before your king could support the pawn. King first, pawn push second.'),
  },
  {
    id: 'promoting-passed-pawn-2',
    keyMoves: [1, 5, 7],
    distinctnessNote: "The fix, played to promotion: Ke3 first, then e5 with the king’s support; the e-pawn later keeps Black busy while the g-pawn queens.",
    startFen: '8/8/8/6k1/4P2p/5K2/6P1/8 w - - 1 91',
    moves: ["f3e3","g5g4","e4e5","g4f5","e3d4","f5e6","d4e4","e6d7","e4f5","d7e7","e5e6","e7e8","f5f6","e8f8","f6g5","f8e7","g5h4","e7e6","g2g4","e6f6","h4h5","f6g7","h5g5","g7h7","g5f6","h7h6","g4g5","h6h7","f6f7","h7h8","f7g6","h8g8","g6h6","g8f7","g5g6","f7f8","h6h7","f8e7","g6g7","e7f7","g7g8q"],
    coachText: {
      1: paragraphs("Same position.", "Before pushing, bring the king to e3. From there it can reach d4 and protect the pawn on e5.", "This is the only move that wins.", "Play Ke3."),
      3: paragraphs("Black’s king went to g4.", "Now the push works: if Black’s king comes to f5, your king can defend the pawn from d4.", "Play e5."),
      5: paragraphs("Black’s king attacks the pawn, just as before.", "This time your king defends it from d4. Again, this is the only winning move.", "Play Kd4."),
      7: paragraphs("Smyslov resigned after e5. From here on, this is how the win goes.", "Black’s king blocks e6. Only Ke4 keeps the win: your king stands opposite Black’s and stops it coming closer.", "Play Ke4."),
      9: paragraphs("Black’s king stepped back, so walk around to f5, beside the pawn.", "Play Kf5."),
      11: paragraphs("Your king on f5 guards e6, so the pawn can advance.", "Play e6."),
      13: paragraphs("Keep the king beside the pawn.", "Play Kf6."),
      15: paragraphs("Black’s king blocks e7 and e8, so the e-pawn cannot promote by itself.", "It still has a job: it keeps Black’s king busy. Go and take Black’s h-pawn.", "Play Kg5."),
      17: paragraphs("Take the h-pawn. Black’s king will take your e-pawn, but your g-pawn is now passed.", "Play Kxh4."),
      19: paragraphs("Black took the e-pawn. Now the g-pawn advances, with your king beside it.", "Play g4."),
      21: paragraphs("King first: keep it ahead of the pawn.", "Play Kh5."),
      23: paragraphs(
        'Black’s king blocks the pawn’s path from g7.',
        'Bring your king up beside the pawn.',
        'Play Kg5.',
      ),
      25: paragraphs("Your king takes the square in front of the pawn’s path.", "Play Kf6."),
      27: paragraphs("Now push, with check.", "Play g5+."),
      29: paragraphs("Keep Black’s king out of the way.", "Play Kf7."),
      31: paragraphs(
        'Black’s king is in the corner.',
        'Step in front of your pawn, onto the sixth rank: from there the ending wins.',
        'Play Kg6.',
      ),
      33: paragraphs(
        'Black’s king faces yours.',
        'Step aside to h6, keeping your king ahead of the pawn.',
        'Play Kh6.',
      ),
      35: paragraphs("The king is in front, so the pawn advances with check.", "Play g6+."),
      37: paragraphs("Your king guards g8, the promotion square.", "Play Kh7."),
      39: paragraphs(
        'Your king on h7 guards g8.',
        'Push.',
        'Play g7.',
      ),
      41: paragraphs("The pawn promotes.", "Play g8=Q+."),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'e3', color: 'green' }], squares: [{ square: 'd4', color: 'blue' }, { square: 'e5', color: 'yellow' }], note: "Blue is d4, where your king can support the pawn. Yellow is the pawn’s next square." },
      3: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }, { from: 'e3', to: 'd4', color: 'blue' }], squares: [], note: "Green is the push. Blue shows your king ready to defend from d4." },
      5: { arrows: [{ from: 'e3', to: 'd4', color: 'green' }, { from: 'f5', to: 'e5', color: 'red' }], squares: [], note: "Red is Black’s attack on the pawn. Green is your king defending it." },
      7: { arrows: [{ from: 'd4', to: 'e4', color: 'green' }], note: 'Green faces Black’s king, which blocks the pawn.' },
      9: { arrows: [{ from: 'e4', to: 'f5', color: 'green' }], squares: [{ square: 'e6', color: 'yellow' }], note: "Yellow is the pawn’s next square. Your king goes beside it." },
      11: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }, { from: 'f5', to: 'e6', color: 'blue' }], squares: [], note: "Blue shows your king guarding e6." },
      13: { arrows: [{ from: 'f5', to: 'f6', color: 'green' }], squares: [], note: "Green keeps the king beside the pawn." },
      15: { arrows: [{ from: 'f6', to: 'g5', color: 'green' }] },
      17: { arrows: [{ from: 'g5', to: 'h4', color: 'green' }] },
      19: { arrows: [{ from: 'g2', to: 'g4', color: 'green' }], squares: [], note: "Green starts the g-pawn on its way." },
      21: { arrows: [{ from: 'h4', to: 'h5', color: 'green' }], squares: [], note: "Green keeps the king ahead of the pawn." },
      23: { arrows: [{ from: 'h5', to: 'g5', color: 'green' }], squares: [], note: "Green: the king leads." },
      25: { arrows: [{ from: 'g5', to: 'f6', color: 'green' }], squares: [{ square: 'g6', color: 'yellow' }], note: "Yellow is a square in front of the pawn. Your king controls it." },
      27: { arrows: [{ from: 'g4', to: 'g5', color: 'green' }], squares: [], note: "Green pushes with check." },
      29: { arrows: [{ from: 'f6', to: 'f7', color: 'green' }], squares: [], note: "Green keeps Black’s king out." },
      31: { arrows: [{ from: 'f7', to: 'g6', color: 'green' }], squares: [], note: "Green: the king stays in front." },
      33: { arrows: [{ from: 'g6', to: 'h6', color: 'green' }], squares: [], note: "Green: the king stays in front." },
      35: { arrows: [{ from: 'g5', to: 'g6', color: 'green' }], squares: [], note: "Green pushes with check." },
      37: { arrows: [{ from: 'h6', to: 'h7', color: 'green' }], squares: [{ square: 'g8', color: 'blue' }], note: "Blue is g8, the promotion square your king guards." },
      39: { arrows: [{ from: 'g6', to: 'g7', color: 'green' }], squares: [], note: "Green keeps the pawn moving." },
      41: { arrows: [{ from: 'g7', to: 'g8', color: 'green' }], squares: [], note: "Green promotes." },
    },
    refutations: {
      1: {
        e4e5: { text: paragraphs("You tested this already.", "Black’s king goes to f5 and wins the pawn."), reply: 'g5f5' },
        g2g4: { text: paragraphs("Black captures en passant: the h4-pawn takes on g3.", "The win is gone. Bring the king first."), reply: 'h4g3' },
      },
    },
    completionText: paragraphs("White wins.", "The e-pawn only advanced with the king’s support. When Black’s king blocked it, it still kept Black busy while your king won the h-pawn and the g-pawn queened.", "Before you push, make sure your king can protect the pawn’s next square."),
  },
  {
    id: 'promoting-passed-pawn-3',
    practiceEligible: true,
    keyMoves: [],
    distinctnessNote: "One variable changed: Black’s king on d4. The push still waits for the king, this time because of Black’s h-pawn.",
    startFen: '8/8/8/8/3kP2p/5K2/6P1/8 w - - 0 1',
    moves: ["f3f4","d4c5","e4e5","c5d5","f4f5","d5c5","e5e6","c5c6","e6e7","c6d7","e7e8q"],
    coachText: {
      1: paragraphs("One thing changed: Black’s king is on d4, on the other side of your pawn.", "Pushing e5 still fails: Black answers h3, swaps off your g-pawn, then takes e5.", "Bring the king to f4 first. It protects e5 and watches Black’s h-pawn.", "Play Kf4."),
      3: paragraphs("Your king protects e5, so the push is safe now.", "Play e5."),
      5: paragraphs(
        'Black’s king attacks your pawn, but your king protects it.',
        'Bring the king up beside the pawn again.',
        'Play Kf5.',
      ),
      7: paragraphs("Your king on f5 guards e6.", "Play e6."),
      9: paragraphs("Black’s king cannot reach the pawn’s path in time.", "Play e7."),
      11: paragraphs("The pawn promotes.", "Play e8=Q+."),
    },
    visuals: {
      1: { arrows: [{ from: 'f3', to: 'f4', color: 'green' }], squares: [{ square: 'e5', color: 'blue' }], note: 'Blue is e5, which your king will protect.' },
      3: { arrows: [{ from: 'e4', to: 'e5', color: 'green' }, { from: 'f4', to: 'e5', color: 'blue' }], squares: [], note: "Blue shows your king protecting e5." },
      5: { arrows: [{ from: 'f4', to: 'f5', color: 'green' }], squares: [], note: "Green brings the king beside the pawn." },
      7: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }, { from: 'f5', to: 'e6', color: 'blue' }], squares: [], note: "Blue shows your king guarding e6." },
      9: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }], squares: [], note: "Green keeps the pawn moving." },
      11: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], squares: [], note: "Green promotes." },
    },
    refutations: {
      1: { e4e5: { text: paragraphs("Black answers h3.", "After your g-pawn takes it, Black’s king takes e5, and you are left with a rook pawn that only draws.", "Bring the king first."), reply: 'h4h3' } },
    },
    completionText: paragraphs("The pawn promoted, with the king beside it at every step.", "Here the danger was Black’s h-pawn, not Black’s king, but the rule is the same: improve the king, then push."),
  },
  {
    id: 'promoting-passed-pawn-4',
    practiceEligible: true,
    keyMoves: [1],
    distinctnessNote: "Real game: Fischer–Bisguier, US Championship 1958. The king walks four times before the pawn moves once.",
    startFen: '8/3k4/8/1P6/K7/8/8/8 w - - 0 83',
    moves: ["a4a5","d7c7","a5a6","c7b8","a6b6","b8c8","b6a7","c8c7","b5b6","c7c8","b6b7","c8c7","b7b8q"],
    coachText: {
      1: paragraphs("A real game: Fischer against Bisguier, US Championship 1958. You are White.", "Pushing b6 lets Black’s king come in front of the pawn, and it is only a draw.", "Fischer brought his king forward first. Ka5 is the only winning move.", "Play Ka5."),
      3: paragraphs("Keep the king ahead of the pawn. Pushing would still only draw.", "Play Ka6."),
      5: paragraphs("Your king keeps taking squares in front of the pawn.", "Play Kb6."),
      7: paragraphs("One more step, and your king will guard b8, the promotion square.", "Play Ka7."),
      9: paragraphs("Bisguier resigned here. Your king guards b8, so the pawn can now run.", "Play b6+."),
      11: paragraphs("Keep pushing with check.", "Play b7+."),
      13: paragraphs("Your king guards b8, so the pawn promotes safely.", "Play b8=Q+."),
    },
    visuals: {
      1: { arrows: [{ from: 'a4', to: 'a5', color: 'green' }], squares: [{ square: 'b6', color: 'yellow' }], note: "Yellow is the pawn’s next square. The king goes first." },
      3: { arrows: [{ from: 'a5', to: 'a6', color: 'green' }], squares: [], note: "Green keeps the king ahead of the pawn." },
      5: { arrows: [{ from: 'a6', to: 'b6', color: 'green' }], squares: [], note: "Green takes another square in front of the pawn." },
      7: { arrows: [{ from: 'b6', to: 'a7', color: 'green' }], squares: [{ square: 'b8', color: 'blue' }], note: "Blue is b8, the promotion square your king will guard." },
      9: { arrows: [{ from: 'b5', to: 'b6', color: 'green' }, { from: 'a7', to: 'b8', color: 'blue' }], squares: [], note: "Blue shows your king guarding b8." },
      11: { arrows: [{ from: 'b6', to: 'b7', color: 'green' }], squares: [], note: "Green pushes with check." },
      13: { arrows: [{ from: 'b7', to: 'b8', color: 'green' }], squares: [], note: "Green promotes on a square your king guards." },
    },
    refutations: {
      1: { b5b6: { text: paragraphs("Black’s king comes to c6, in front of the pawn’s path.", "It is only a draw. Bring the king first."), reply: 'd7c6' } },
    },
    completionText: paragraphs("Fischer’s king walked four times before the pawn moved once.", "The pawn only ran when the king guarded its promotion square."),
  },
  {
    id: 'promoting-passed-pawn-5',
    practiceEligible: true,
    distinctnessNote: "Real game: Smyslov–Ivkov, 1962. e6 draws; Kd5 first, then the pawn runs with the king beside it.",
    startFen: '8/7p/8/4P1k1/3K4/8/8/8 w - - 0 52',
    moves: ["d4d5","g5f5","e5e6","f5f6","d5d6","f6g6","e6e7","g6f7","d6d7","f7f6","e7e8q"],
    coachText: {
      1: paragraphs("You are White. Pushing e6 now only draws.", "Smyslov played Kd5, bringing his king up to guard e6 first.", "Play Kd5."),
      3: paragraphs("Ivkov resigned here. The rest shows the plan.", "Your king on d5 guards e6, so the pawn can advance.", "Play e6."),
      5: paragraphs("Bring the king up beside the pawn again.", "Play Kd6."),
      7: paragraphs("Your king on d6 guards e7.", "Play e7."),
      9: paragraphs("Your king guards e8, the promotion square.", "Play Kd7."),
      11: paragraphs("The pawn promotes.", "Play e8=Q."),
    },
    visuals: {
      1: { arrows: [{ from: 'd4', to: 'd5', color: 'green' }], squares: [{ square: 'e6', color: 'yellow' }], note: "Yellow is the pawn’s next square. The king goes first." },
      3: { arrows: [{ from: 'e5', to: 'e6', color: 'green' }, { from: 'd5', to: 'e6', color: 'blue' }], squares: [], note: "Blue shows your king guarding e6." },
      5: { arrows: [{ from: 'd5', to: 'd6', color: 'green' }], squares: [], note: "Green brings the king beside the pawn." },
      7: { arrows: [{ from: 'e6', to: 'e7', color: 'green' }, { from: 'd6', to: 'e7', color: 'blue' }], squares: [], note: "Blue shows your king guarding e7." },
      9: { arrows: [{ from: 'd6', to: 'd7', color: 'green' }], squares: [{ square: 'e8', color: 'blue' }], note: "Blue is e8, the promotion square your king will guard." },
      11: { arrows: [{ from: 'e7', to: 'e8', color: 'green' }], squares: [], note: "Green promotes." },
    },
    refutations: {
      1: { e5e6: paragraphs("The pawn runs ahead of its king.", "Without your king’s support, Black holds the draw. Bring the king first.") },
    },
    completionText: paragraphs("Smyslov won the game.", "At every step the king guarded the pawn’s next square before the pawn moved."),
  },
  {
    id: 'promoting-passed-pawn-6',
    practiceEligible: true,
    learnerSide: 'black',
    distinctnessNote: "Real game: Burn–Rubinstein, 1912. ...g5 draws; the king leads the pawn to promotion.",
    startFen: '8/8/6p1/8/5k2/8/4K3/8 b - - 3 64',
    moves: ["f4g3","e2e3","g6g5","e3e2","g5g4","e2f1","g3h2","f1f2","g4g3","f2f3","g3g2","f3f2","g2g1q"],
    coachText: {
      1: paragraphs("You are Black. Pushing g5 only draws.", "Rubinstein played Kg3, taking his king ahead of the pawn.", "Play Kg3."),
      3: paragraphs("Burn resigned here. The rest shows why.", "Your king is in front, so the pawn can follow it.", "Play g5."),
      5: paragraphs("Keep pushing while your king covers the pawn’s path.", "Play g4."),
      7: paragraphs("Your king takes h2, guarding g1, the promotion square.", "Play Kh2."),
      9: paragraphs("The pawn advances with check.", "Play g3+."),
      11: paragraphs(
        'Push again: your king guards g1.',
        'Play g2.',
      ),
      13: paragraphs("The pawn promotes with check.", "Play g1=Q+."),
    },
    visuals: {
      1: { arrows: [{ from: 'f4', to: 'g3', color: 'green' }], squares: [{ square: 'g5', color: 'yellow' }], note: "Yellow is the pawn’s next square. The king goes first." },
      3: { arrows: [{ from: 'g6', to: 'g5', color: 'green' }], squares: [], note: "Green: the pawn follows its king." },
      5: { arrows: [{ from: 'g5', to: 'g4', color: 'green' }], squares: [], note: "Green keeps the pawn moving." },
      7: { arrows: [{ from: 'g3', to: 'h2', color: 'green' }], squares: [{ square: 'g1', color: 'blue' }], note: "Blue is g1, the promotion square your king will guard." },
      9: { arrows: [{ from: 'g4', to: 'g3', color: 'green' }], squares: [], note: "Green keeps the pawn moving." },
      11: { arrows: [{ from: 'g3', to: 'g2', color: 'green' }, { from: 'h2', to: 'g1', color: 'blue' }], squares: [], note: "Blue shows your king guarding g1." },
      13: { arrows: [{ from: 'g2', to: 'g1', color: 'green' }], squares: [], note: "Green promotes." },
    },
    refutations: {
      1: { g6g5: paragraphs("The pawn runs ahead of its king.", "Without your king’s support, White holds the draw. Bring the king first.") },
    },
    completionText: paragraphs("Rubinstein won the game.", "His king went first and guarded the promotion square, and the pawn followed.", "When the defending king can stop the pawn, the king leads and the pawn follows."),
  },
].map((scene, index, all) => ({
  name: 'Promoting a Passed Pawn',
  techniqueSummary: SUMMARY,
  learnerSide: 'white',
  sequenceId: 'promoting-passed-pawn-1',
  sequenceIndex: index + 1,
  sequenceCount: all.length,
  ...scene,
}));
