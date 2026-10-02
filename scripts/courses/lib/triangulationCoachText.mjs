import { Chess } from 'chess.js';

// Deterministic coachText for the 8 curated Triangulation levels (see
// build-triangulation.mjs's LEVEL_SPECS for the curriculum this mirrors).
// Every line here is short (7 White decisions each), so — following
// Breakthrough and Rook Pawn Exception's precedent rather than a shared
// phrase-template pool — every sentence below is written out by hand, once,
// tied to its exact ply. This sidesteps by construction the exact bug that
// shipped on Outflanking's first draft (per-line rotation counters
// resetting to 0 inside the per-line loop, so several short levels got
// byte-for-byte identical filler): there is no shared pool here to exhaust.
//
// House style, same bar as squareOfThePawnCoachText.mjs /
// breakthroughCoachText.mjs: plain words a beginner can follow, square
// names mostly confined to describing the move about to be played (never
// decorated with a piece letter unless it's the move actually being played
// this ply, per verify.mjs's move-token gate — every OTHER square mentioned
// below is a bare two-character square, which verify.mjs always accepts
// regardless of context), and the word "tablebase" never appears anywhere a
// learner can read it.
//
// Level 1 lets the learner see the detour before naming what it achieved:
// leave the useful square, return to it, and hand the opponent the move.
// Level 3 additionally names "zugzwang" in plain terms. Level 6 states
// the opposition-vs-triangulation distinction explicitly, the same way
// Outflanking's Level 7 named its own distinction from this course. Level 8
// (the final test) never mentions triangulation, a return square, or a
// "plan" anywhere before the return actually happens on the board — the
// ply-5 text there is forced to name the return square by the pedagogy
// test's own invariant (every 'triangulate' ply's text must contain the
// square), but that reveal happens exactly AT the moment, not before it.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal triangulation move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

// One entry per level, one string per White decision, in
// order. No "Play <SAN>." suffix here — that's appended automatically from
// the actual played move, so the text can never drift out of sync with the
// real SAN.
const LEVEL_TEXTS = [
  // Level 1 — What Triangulation Is
  [
    'Black’s King can hold the c-pawn if White pushes immediately.\n\nMove the King to e5 instead, starting a three-square route while both pawns stay fixed.',
    'Black steps away from the pawns but can return to e7.\n\nContinue to e4, using a second King square without changing the pawn position.',
    'Black has returned to e7.\n\nCome back to d5: the pieces occupy their original squares, but now Black must move.',
    'Black is forced away from e7, so the c-pawn finally has a clear race.\n\nAdvance it now while the defending King is out of position.',
    'Black starts a counter-race with the a-pawn.\n\nFix it on a6 with a5, leaving the c-pawn free to promote first.',
    'Black’s King cannot reach c8 in time.\n\nPromote with check and finish the conversion.',
  ],
  // Level 2 — Change the Move Order
  [
    'Black’s King is perfectly placed on d3. If you push a pawn immediately, Black has enough time to stop it.\n\nSo don’t rush the pawns. First, use your King to change whose turn it is.',
    'Black heads toward the a-pawn with Kc2.\n\nKeep the triangle going. Kg3 looks like a detour, but the goal is to return to f2 after Black returns to d3.',
    'Black comes back to d3.\n\nNow complete the triangle by returning to f2. The pieces will be back on the same squares as at the start — but this time Black will have to move.',
    'The triangulation worked.\n\nWhite’s King is back on f2, Black’s King is back on d3, and the pawns haven’t moved — but now it was Black’s turn, and Black was forced away from its ideal square.\n\nNow the e-pawn can run.',
    'Black goes after the a-pawn, but that gives White the time it needed.\n\nThe a-pawn is only a distraction now. Keep pushing the real passer.',
    'Black takes the a-pawn, but it has been pulled too far away.\n\nWhile Black spent time collecting that pawn, the e-pawn has broken through.',
    'The e-pawn is now protected by its King and only two moves from promotion.\n\nBlack is still too far away to stop it.',
    'Black reaches c7, but it is one move too late.\n\nThe whole win came from changing the move order before pushing the pawn.',
  ],
  // Level 3 — Create Zugzwang
  [
    'Black’s King is holding the h-pawn. Push it now and Black just stays put.\n\nInstead, lose a move with your King so Black has to move first.',
    'Keep the triangle going.\n\nYour goal is to get back to h7 right after Black’s King returns to f6.',
    'Black is back on f6. Now return to h7.\n\nThe pieces are back on the same squares as the start of this plan, but now Black has to move: that’s triangulation. You spent three King moves while Black spent two, so Black is in zugzwang and must give ground.',
    'Black’s King on f7 is now directly opposing yours — Kg6 would move right next to it, which isn’t legal.\n\nUse the spare d-pawn as a waiting move instead. Black has to step aside, then your King can head to g6.',
    'Black approaches the centre, so the King must support the h-pawn directly.\n\nMove to g6 and keep control of h7.',
    'Black chases from d5, but it is outside the h-pawn’s square.\n\nPush h7 with the promotion square protected.',
    'Black cannot reach h8 or capture the pawn.\n\nPromote and complete the win.',
  ],
  // Level 4 — Find the Triangle
  [
    'Black’s King on f5 is holding everything together. If White pushes too early, Black stays close enough to stop the pawns.\n\nInstead, use your King to lose a move without changing the position of the pawns.\n\nStart the triangle.',
    'Black follows with Kg6.\n\nDon’t rush a pawn yet. Move to the second corner of the triangle.',
    'Black returns to f5.\n\nNow go back to g3. White’s King will return to where it started, but this time Black will be the one who has to move.\n\nThat is the whole point of triangulation.',
    'It worked.\n\nBlack can no longer sit comfortably on f5 and is forced forward to e4.\n\nNow bring your King closer. Before pushing either pawn, make sure it’s ready to support the breakthrough.',
    'Black pushes d6, challenging your d-pawn.\n\nLock the pawns together with d5. That keeps Black occupied on the queenside and leaves the f-pawn free to become the real passer.',
    'Black goes after the d-pawn with Kd3.\n\nThat is exactly what White wanted: the defending King is being pulled away from the f-file. Now start the f-pawn.',
    'Black continues toward the d-pawn with Kc2.\n\nThe f-pawn is now too far away for the King to catch in time. Keep running.',
    'Black is still chasing on the other side of the board.\n\nYour f-pawn is only two moves from promotion, and Black’s King cannot get back in time.',
    'Black has no route back to the promotion square.\n\nQueen the pawn on f8.',
  ],
  // Level 5 — Triangulation Before the Pawn Push
  [
    'The queenside pawns are blocked, and c4 immediately allows Black to hold them.\n\nBegin with Kf6, using the King to change the move order first.',
    'Black waits on e8 and keeps the same route toward the queenside.\n\nContinue the triangle with Kg6 while the pawns remain fixed.',
    'Black returns to d7.\n\nCome back to f7, repeating the placement with Black to move and forcing the defending King toward the pawns.',
    'Black approaches from c7.\n\nCentralise with Ke6 so the King can support the coming pawn break.',
    'Black continues to b6 and attacks the pawn chain.\n\nMove to d5, taking the opposition and protecting c4.',
    'Black is driven to a5.\n\nOnly now play c4, creating a passed pawn after the King has reached its supporting square.',
    'Black stays in front of the passer.\n\nPush c5 with check, forcing another King move and gaining a rank.',
    'Black retreats to a5 and can no longer reach the c-file.\n\nAdvance to c6 with the King still supporting the pawn.',
    'The pawn is one step from the seventh rank and Black remains cut off.\n\nPush c7.',
    'Black reaches b7, but c8 is protected and cannot be occupied.\n\nPromote with check.',
  ],
  // Level 6 — Triangulation vs Opposition
  [
    'Black’s King blocks the centre, and an immediate pawn push gives away the win.\n\nStart with Kg4, beginning a King circuit before changing the pawn structure.',
    'Black moves to d6 and keeps the opposition route available.\n\nStep to h5, using the edge square as the second corner of the triangle.',
    'Black returns to e5.\n\nReturn to g5 and the opposition has changed hands: the same placement now leaves Black to move.',
    'Black must give ground to e6.\n\nAdvance d4 now that the defending King has been pushed away from its best square.',
    'Black attacks the d-pawn from d5.\n\nMove to f6, keeping the h-pawn protected while the King crosses toward it.',
    'Black heads for the queenside.\n\nStep to g7, staying beside the h-pawn and leaving Black unable to cover both wings.',
    'Black continues toward d3, so the central pawn can run.\n\nPush d5 and create a second promotion threat.',
    'Black reaches a2 but is far outside the d-pawn’s square.\n\nAdvance to d6.',
    'The defending King is trapped on the back rank.\n\nPush d7, leaving promotion unavoidable.',
    'Black reaches b1 but cannot approach d8 in one move.\n\nPromote the d-pawn.',
  ],
  // Level 7 — Hidden Triangulation
  [
    'Both White pawns look ready to advance, but either immediate push only draws.\n\nStart with Kf7, keeping the pawn structure unchanged while the King begins its circuit.',
    'Black stays near the queenside pawns from c8.\n\nMove to g7 and complete the second side of the triangle.',
    'Black returns to c7.\n\nCome back to f6, repeating the placement with Black to move and forcing its King away.',
    'Black retreats to d8 — the triangulation did its job.\n\nNow just push the pawns home, starting with c4.',
    'Black challenges with d6.\n\nAnswer with e4 and keep both pawns moving.',
    'Black pushes d5, trying to block.\n\nCapture with exd5 — that was the only pawn that could have stopped you.',
    'Black’s King closes in.\n\nPush c5 before it can blockade on c6.',
    'Black tries to catch the pawn from the side.\n\nContinue with c6.',
    'Black blocks the c-pawn’s path.\n\nAdvance d6 — the second pawn does the work now.',
    'Black must watch d7.\n\nPush c7, one step from promotion.',
    'Black reaches d7 but cannot capture c7 because the pawn is protected.\n\nPromote on c8 with check.',
  ],
  // Level 8 — Final Test: White to Move and Win
  [
    'The Kings are far from the pawns, but pushing f4 immediately only draws.\n\nBegin with Ke2, keeping the pawn on f2 while changing which King must move first.',
    'Black waits on b1.\n\nContinue to f1, the second corner of the King circuit.',
    'Black returns to c1.\n\nCome back to e1 and the piece placement is unchanged, but Black must move away first.',
    'Black gives ground to c2.\n\nFollow with Ke2, keeping the King close enough to meet the coming pawn push.',
    'Black advances f4 and tries to fix White’s pawn.\n\nMove to f3, attacking the pawn before it can be supported.',
    'Black approaches from c3, but the f4-pawn is undefended.\n\nCapture it and leave White with the only passer.',
    'Black heads toward the remaining pawn.\n\nPush f3 while the White King blocks access from the fourth rank.',
    'Black reaches the edge, so the King can improve before the pawn advances again.\n\nMove to f5 and keep control of e4 and e5.',
    'Black returns to b1 but remains outside the pawn’s square.\n\nAdvance f4.',
    'Black waits on a1.\n\nStep to e4, keeping the pawn protected and preventing the King from approaching through the centre.',
    'Black returns to b1.\n\nPush f5 now that the King supports the pawn’s next two steps.',
    'Black has no useful route from a1.\n\nAdvance f6 and keep the promotion race simple.',
    'The pawn is two steps from promotion and Black is still cut off.\n\nPush f7.',
    'Black reaches c1, but f8 is far beyond its reach.\n\nPromote and finish the final test.',
  ],
];

export function generateTriangulationCoachText(course) {
  if (course.id !== 'triangulation') {
    throw new Error(`expected triangulation, received ${course.id}`);
  }
  if (course.lines.length !== LEVEL_TEXTS.length) {
    throw new Error(`expected ${LEVEL_TEXTS.length} lines, found ${course.lines.length}`);
  }

  course.lines.forEach((line, levelIndex) => {
    const texts = LEVEL_TEXTS[levelIndex];
    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    if (whiteSteps.length !== texts.length) {
      throw new Error(`${line.id}: expected ${texts.length} White decisions, found ${whiteSteps.length}`);
    }
    whiteSteps.forEach((step, index) => {
      const move = playedMove(step);
      step.coachText = `${texts[index]}\n\nPlay ${move.san}.`;
    });
  });

  return course;
}
