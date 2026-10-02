/**
 * scripts/courses/lib/lucenaCoachText.mjs
 *
 * Hand-written techniqueSummary + coachText for The Lucena Position,
 * replacing the mechanical, template-generated versions that
 * applyLucenaPedagogy() (lucenaPedagogy.mjs) used to produce. That
 * function is still run first in build-lucena.mjs — it does real,
 * board-derived work this course depends on (trimming "beside-own-king"
 * the moment the defending rook falls, and assigning each move's
 * checkpointId by detecting the bridge/cutoff/escape phases from the
 * actual position) — this module only overwrites the two user-facing
 * text fields afterward.
 *
 * Every entry here was checked against the real shipped moveSan/FEN at
 * that ply before being written; see scripts/courses/reports for the
 * underlying generation data. Same contract as the other courses: raw
 * text ends with literal "Play <SAN>.", opening move <=70 words, later
 * moves <=55, no banned filler.
 */

const TECHNIQUE_SUMMARIES = {
  'checks-from-behind':
    "The classic case: rear checks force you to build the full fourth-rank bridge before the king can walk in safely.",
  'checks-from-the-side-same-side':
    "When the checking rook sits off to the side instead of behind, walk your king toward it — the checks run out well before you reach the corner.",
  'checks-from-the-side-opposite-side':
    "Same idea mirrored to the other flank: walk toward the checks and keep the queening square clear until the king is tucked in beside it.",
  'beside-own-king':
    "The defending rook and king get tangled together on the same side of the board — a well-timed discovered check wins the rook outright, before promotion is even the goal.",
  'rook-pawn-draw':
    "A rook pawn in the extreme corner leaves no bridge room, so with the defending king already close, the checks never run out — a draw despite the extra pawn.",
  'rook-pawn-win':
    "Same rook-pawn corner, but the defending king starts one file further away — just enough room for your king to shake off the checks before coming back to finish the job.",
  approach:
    "This is not Lucena yet: the attacking king still has to fight through checks and reach the queening square before the bridge technique can even begin.",
  'spot-the-check':
    "The bridge rook almost has to cross a square Black's rook already covers along the open rank — spot that before moving there, and the rest is the familiar pattern.",
};

const LINE_NAMES = {
  'spot-the-check': 'Level 8 — Watch the Open Rank',
};

const REWRITES = {
  'checks-from-behind': {
    1: "Welcome to The Lucena Position — the single most important technique in rook endgames. King and pawn are one step from queening, but Black's rook keeps checking to stop it. The fix is 'building a bridge': get your rook to the 4th rank so it can block a check by sliding across, instead of your king running forever. Play Re1.",
    3: "Repositioning the rook, watching for the right moment to head to the 4th rank. Play Re5.",
    5: "Check of your own, gaining a tempo while Black's king reacts. Play Rf5+.",
    7: "King heads toward the queening corner — these checks are coming from directly behind, so there's no side to just walk away to yet. Play Ke8.",
    9: "Sidestepping the check. Play Kf8.",
    11: "Repositioning the rook to cut off Black's king from behind. Play Rf7.",
    13: "Back toward the pawn's file. Play Ke8.",
    15: "Shifting the rook toward the 4th rank — the bridge is close now. Play Rf4.",
    17: "Another check to dodge, still no bridge quite in place yet. Play Kf8.",
    19: "Continuing to work toward the corner. Play Ke7.",
    21: "One more check to sidestep. Play Kd6.",
    23: "And another. Play Kc6.",
    25: "Here's the bridge: the rook lands on the 4th rank on the right file, ready to block any check along it by sliding across. Play Rc4.",
    27: "With the bridge built, the king tucks in beside the pawn — Black's checks have nowhere left to land. Play Kc7.",
    29: "Queens with check. The whole point of the last 25 moves was to make this single move possible. Play d8=Q+.",
  },
  'checks-from-the-side-same-side': {
    1: "This time the checks will come from the side, along a rank, rather than from directly behind — a genuinely easier case, since the king can just walk toward them instead of needing the bridge. Play Re1.",
    3: "Check, forcing a reaction. Play Rf1+.",
    5: "Heading toward the queening corner. Play Ke8.",
    7: "Sidestepping onto d8 — the queening square itself, for now. Play Kd8.",
    9: "The king's reached d8 itself, which blocks its own pawn — repositioning the rook while that gets sorted out. Play Rf4.",
    11: "Continuing the walk toward the corner. Play Ke7.",
    13: "One more step, closer to shutting the checks down entirely. Play Kd6.",
    15: "Closer still. Play Kc6.",
    17: "Repositioning the rook to help finish. Play Rc4.",
    19: "Nearly there — Black's checks are running out of useful squares. Play Kc7.",
    21: "With the king safely tucked in, the rook goes on the attack instead — check. Play Rc5+.",
    23: "Continuing to press. Play Rc4+.",
    25: "One more check. Play Rc3+.",
    27: "One more check — and this one the king will simply capture. That's fine: the whole point of the chase was to drag it far from the pawn, not to keep the rook. Play Rf3+.",
    29: "Queens — the rook's gone, but Black's king and rook are both too far away to matter now. Play d8=Q.",
  },
  'checks-from-the-side-opposite-side': {
    1: "Same idea, mirrored — checks from the side work the same way no matter which flank they come from. Play Re1.",
    3: "Repositioning the rook — no check to react to yet, just getting it to a more useful file. Play Rh1.",
    5: "Heading toward the corner. Play Ke8.",
    7: "Check, so the king steps back onto f8 — its own pawn's square, but safe for the moment. Play Kf8.",
    9: "Continuing to reposition the rook usefully. Play Rh4.",
    11: "One more shift. Play Rg4.",
    13: "Controlling the 7th rank, so the king can't sneak closer via e7 or f7. Play Rg7.",
    15: "Nearly at the corner. Play Kg8.",
    17: "Check, using the rook actively. Play Rg5+.",
    19: "Repositioning once more. Play Rg1.",
    21: "Back to controlling the 7th rank. Play Rg7.",
    23: "Queens with check — the side-check case resolves itself once the king's safely tucked away. Play f8=Q+.",
  },
  'beside-own-king': {
    1: "Welcome to a twist on the usual setup: White's own king starts on the queening square itself, which would block the pawn's own promotion — so it has to move off first, before anything else. Play Kb8.",
    3: "Black checks straight away along the rank the king just vacated. Step out of it. Play Kb7.",
    5: "No immediate threat — reposition the rook toward the action. Play Rb1.",
    7: "Black's rook returns to e7 — but with its own king still on d7 between them, it isn't actually threatening anything along the rank. Continue toward the fourth rank. Play Rb4.",
    9: "By stepping off d7, Black's king itself uncovers a check from the rook behind it — a discovered check. Step out of it. Play Ka6.",
    11: "Check along the e-file — the king has to move, and can't also stay close enough to defend the rook it leaves behind. Play Re4+.",
    13: "With the king driven off, the rook on e8 is simply undefended — take it. From here it's just king and rook against a bare king. Play Rxe8.",
  },
  'rook-pawn-draw': {
    1: "Here's why rook pawns break even this technique: there's no room to build a bridge or walk the king to safety in the a8 corner, so with Black's king already close enough, the checks simply never stop. Play Rc1+.",
    3: "Sidestepping, but there's nowhere to actually hide from the next one. Play Rd1+.",
    5: "Same story — every square the king tries, Black's rook has an answer. Play Rc1+.",
    7: "And it repeats forever: perpetual check, and a draw no matter how good the technique is otherwise. Play Rd1+.",
  },
  'rook-pawn-win': {
    1: "Same rook-pawn setup, but Black's king starts further away this time — just enough room for White's king to shake off the checks by walking across the open board instead of trying to hide in the corner. Play Kb7.",
    3: "Sidestepping, buying time to get further from the corner. Play Ka6.",
    5: "Another step away from the checks. Play Kb6.",
    7: "Continuing the escape. Play Kc5.",
    9: "One more step — the checks are starting to run out of bite. Play Kb4.",
    11: "With some breathing room finally won, the king can head back toward the pawn. Play Kb5.",
    13: "Repositioning the rook now that the immediate danger's passed. Play Rd1.",
    15: "Centralizing the rook on the fourth rank, ready to swing wherever it's needed. Play Rd4.",
    17: "Cutting off Black's king along the a-file. Play Ra4.",
    19: "Bringing the king back toward the action. Play Kb6.",
    21: "One more step. Play Kb7.",
    23: "Check, using the rook actively again now that the position's under control. Play Ra6+.",
    25: "Another check. Play Ra5+.",
    27: "One more. Play Ra4+.",
    29: "Last check before the point's finally made. Play Ra3+.",
    31: "Queens — and even if Black's rook snaps it straight back off, White's other rook on a3 makes this trivial regardless. Play a8=Q.",
  },
  approach: {
    1: "Before you can build a bridge, you have to actually reach the Lucena position in the first place — this level is about that approach, not the technique itself yet. Play Kc6.",
    3: "Sidestepping a check while continuing toward the pawn's queening file. Play Kd6.",
    5: "Another check to dodge. Play Kc7.",
    7: "Heading all the way to the corner — this is the setup, not the bridge yet. Play Kd8.",
    9: "Now that the king's in position, the rook starts getting involved. Play Rf1.",
    11: "Repositioning toward the 4th rank in preparation. Play Rf4.",
    13: "With the setup nearly complete, the king can start the walk that finishes the job. Play Ke7.",
    15: "Sidestepping a check. Play Kf8.",
    17: "Cutting off Black's king from behind. Play Rf7.",
    19: "One more step toward finishing the approach — from here it's the exact same technique as the earlier levels. Play Ke8.",
  },
  'spot-the-check': {
    1: "The bridge rook needs the fourth rank, but the obvious square, e2, sits on the same open rank as Black's rook on c2 — hanging it for free. e4 reaches the rank safely instead. Play Re4.",
    3: "Check, forcing the king to react before anything else. Play Rf4+.",
    5: "Heading toward the corner. Play Ke7.",
    7: "Sidestepping a check. Play Kd6.",
    9: "One more — by now the pattern should be obvious every time it appears. Play Kc6.",
  },
};

export function applyLucenaCoachText(course) {
  if (course.id !== 'lucena-position') {
    throw new Error(`expected lucena-position, received ${course.id}`);
  }

  for (const line of course.lines) {
    const summary = TECHNIQUE_SUMMARIES[line.id];
    if (!summary) throw new Error(`${line.id}: no hand-written techniqueSummary`);
    line.techniqueSummary = summary;
    if (LINE_NAMES[line.id]) line.name = LINE_NAMES[line.id];

    const patch = REWRITES[line.id];
    if (!patch) throw new Error(`${line.id}: no hand-written coachText`);
    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    if (whiteSteps.length !== Object.keys(patch).length) {
      throw new Error(`${line.id}: expected ${Object.keys(patch).length} White decisions, found ${whiteSteps.length}`);
    }
    for (const step of whiteSteps) {
      const text = patch[step.ply];
      if (text === undefined) throw new Error(`${line.id}: no coachText for ply ${step.ply}`);
      step.coachText = text;
    }
  }

  return course;
}
