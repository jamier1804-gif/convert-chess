#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/trade-or-dont-trade.json,
 * PART 1: Levels 1-10 (the "b3 pawn, rooks on the a-file — trading wins" group).
 *
 * In every one of these, Black's rook sits on an open file facing White's,
 * completely undefended by its own king — so White just takes it for free.
 * That leaves White with a full rook plus a pawn against a bare king (Black
 * has no pawn of its own to defend with), which is a totally routine win:
 * box the enemy king into a small area with the rook, walk your own king
 * up to help, then push the pawn home. No sharp calculation required —
 * that's the point of this first half of the course, contrasted with
 * part 2 (Levels 11-20) where the move order of the trade actually matters.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/trade-or-dont-trade.json';

const REWRITES = {
  'b3-pawn-rooks-on-the-a-file-trading-wins-1': {
    1: "Welcome to Trade or Don't Trade. Sometimes taking the enemy's rook is a complete no-brainer that wins no matter how you play it afterward — that's this first stretch of levels. Black's rook is undefended on the open file, so just take it. Play Rxa6.",
    3: "Repositioning the rook to keep restricting the enemy king's escape squares. Play Ra3.",
    5: "Shifting further along the same file, tightening the box. Play Ra5.",
    7: "Check, using the rook actively to push the king toward the edge. Play Ra7+.",
    9: "Switching the rook to a different file — with no counterplay possible, you can take your time finding the cleanest route. Play Rd7.",
    11: "Repositioning once more, still herding the king into a small corner. Play Rh7.",
    13: "Now bring the king up — the rook alone can box Black in, but you still need the king's help to actually deliver mate or escort the pawn. Play Ka2.",
    15: "Shifting the rook to keep the box tight while the king marches up. Play Rf7.",
    17: "Continuing to walk the king toward the action. Play Kb1.",
    19: "One more repositioning, still in full control. Play Rh7.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-2': {
    1: "Same idea, different starting squares — the rook's hanging, so take it and start the simple win. Play Rxa6.",
    3: "Check, pushing the king back immediately. Play Ra7+.",
    5: "Repositioning to keep the box tight. Play Rf7.",
    7: "Shifting the rook to a fresh cutting line. Play Rd7.",
    9: "One more shift, still herding the king. Play Rd5.",
    11: "Switching files again — there's no rush, since Black has nothing to fight back with. Play Rd1.",
    13: "Bringing the king up to help finish the job. Play Kb1.",
    15: "Repositioning the rook once more. Play Rd3.",
    17: "One more step for the king. Play Kb2.",
    19: "Continuing to close the net. Play Ka3.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-3': {
    1: "Take the free rook — check included, since Black's king happened to be standing right next to it. Play Rxa7+.",
    3: "Repositioning the rook to a useful rank. Play Rf7.",
    5: "Bringing the king into play. Play Ka2.",
    7: "With the position fully under control, you can even push the pawn forward now. Play b4.",
    9: "Shifting the rook to cut the king off on a new file. Play Rc7.",
    11: "One more repositioning. Play Rc2.",
    13: "Sliding the rook to press from a different angle. Play Rc5.",
    15: "Continuing to bring the king across. Play Ka3.",
    17: "Repositioning once more, still herding the king toward the edge. Play Rd5.",
    19: "One more shift, closing in for the finish. Play Re5.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-4': {
    1: "Take the hanging rook — there's nothing left for Black to threaten with afterward. Play Rxa7.",
    3: "Repositioning to a fresh cutting file. Play Rg7.",
    5: "With Black's king boxed in, the pawn can start marching too. Play b4.",
    7: "Bringing the king up to help escort it. Play Kb2.",
    9: "Another step for the pawn. Play b5.",
    11: "Shifting the rook to keep the king confined. Play Rh7.",
    13: "The pawn keeps rolling forward. Play b6.",
    15: "Continuing to walk the king in. Play Kb3.",
    17: "Check, using the rook actively to keep Black's king exactly where you want it. Play Rc7+.",
    19: "One more step for the king, closing in on the finish. Play Ka4.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-5': {
    1: "The rook's hanging on the back rank — take it and the rest is just technique. Play Rxa8.",
    3: "With nothing to stop it, the pawn can already start advancing. Play b4.",
    5: "Bringing the king into the game. Play Ka2.",
    7: "Repositioning the rook to keep herding the king. Play Ra7.",
    9: "Shifting to a fresh cutting line. Play Re7.",
    11: "Check, pushing the king toward the corner. Play Rb7+.",
    13: "Continuing to restrict the king's options. Play Rb8.",
    15: "One more step for your own king. Play Ka1.",
    17: "Repositioning the king to stay useful. Play Kb1.",
    19: "Shifting the rook once more, tightening the net for the finish. Play Rb5.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-6': {
    1: "Take the rook with check — a free bonus on top of an already winning position. Play Rxa8+.",
    3: "Repositioning to a fresh file. Play Rf8.",
    5: "Shifting down the file to press from a better rank. Play Rf4.",
    7: "Bringing the king into play — the pieces started unusually far apart here, so getting everyone connected matters. Play Ka2.",
    9: "Repositioning once more. Play Rf2.",
    11: "Switching to a different cutting file. Play Rh2.",
    13: "Sliding all the way along it. Play Rh8.",
    15: "Continuing to bring the king closer to the action. Play Kb2.",
    17: "One more step. Play Kb1.",
    19: "Shifting the rook to keep the king boxed in for the finish. Play Rh3.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-7': {
    1: "Take the free rook — this time your own pawn already has some support in place. Play Rxa6.",
    3: "Repositioning to a fresh file. Play Rg6.",
    5: "Check, using the rook actively. Play Rc6+.",
    7: "Shifting to press from another angle. Play Rf6.",
    9: "Back to the pawn's own file to help it forward safely. Play Ra6.",
    11: "With the king still boxed in, the pawn can advance. Play b4.",
    13: "Repositioning the rook once more. Play Rf6.",
    15: "Shifting to keep the king confined while the pawn runs. Play Rf7.",
    17: "The pawn keeps rolling. Play b5.",
    19: "One more step for it. Play b6.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-8': {
    1: "Take the rook — with the pawn already defended by your own rook, there's no counterplay to worry about. Play Rxa6.",
    3: "Repositioning to a fresh file. Play Rc6.",
    5: "Check, pressing the king back. Play Rc7.",
    7: "Switching files again, in no hurry. Play Rc3.",
    9: "Bringing the king into the game. Play Kb2.",
    11: "Repositioning once more. Play Re3.",
    13: "Shifting to press from a new rank. Play Re4.",
    15: "One more repositioning. Play Re2.",
    17: "Check, tightening the net. Play Rc2+.",
    19: "With everything in place, the pawn can finally advance. Play b4.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-9': {
    1: "Take the free rook — same idea as before, just a slightly different starting picture. Play Rxa6.",
    3: "Repositioning to a fresh cutting file. Play Re6.",
    5: "Shifting to press from another angle. Play Re7.",
    7: "Switching files again. Play Ra7.",
    9: "One more repositioning, still herding the king. Play Rh7.",
    11: "With the king boxed in, the pawn can start moving. Play b4.",
    13: "Shifting the rook once more. Play Rg7.",
    15: "Bringing your own king up to help finish. Play Kb3.",
    17: "The pawn advances again. Play b5.",
    19: "One more step for it. Play b6.",
  },
  'b3-pawn-rooks-on-the-a-file-trading-wins-10': {
    1: "Take the hanging rook to start things off. Play Rxa6.",
    3: "Bringing the king into the game early this time. Play Ka3.",
    5: "Repositioning the rook to a fresh file. Play Ra7.",
    7: "Shifting to keep the king confined. Play Rh7.",
    9: "One more repositioning. Play Rg7.",
    11: "With the king boxed in, the pawn starts its march. Play b4.",
    13: "Another step for it. Play b5.",
    15: "Continuing to bring the king across to help. Play Ka4.",
    17: "The pawn keeps advancing. Play b6.",
    19: "One more step for the king, closing in on the finish. Play Ka5.",
  },
};

const course = JSON.parse(readFileSync(PATH, 'utf8'));
let applied = 0;
for (const line of course.lines) {
  const patch = REWRITES[line.id];
  if (!patch) { console.warn('NO PATCH FOR', line.id); continue; }
  for (const step of line.mainLine) {
    if (patch[step.ply] !== undefined) {
      step.coachText = patch[step.ply];
      applied++;
    }
  }
}
writeFileSync(PATH, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied ${applied} rewritten coachText entries across ${Object.keys(REWRITES).length} levels.\n`);
