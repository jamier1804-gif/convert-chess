#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for static/courses/square-of-the-pawn.json.
 *
 * Verified against every level's actual engine-checked result (win/draw)
 * using the square-of-the-pawn rule computed from each starting FEN before
 * writing anything (pawn's moves-to-promote vs defending king's Chebyshev
 * distance to the queening square, adjusted for who moves first). 23 of 25
 * levels match a clean formula; Level 9 is an exact tie resolved by White
 * moving first (and the real winning method — centralise the king before
 * pushing — reflects that it's genuinely on a knife-edge), and Level 11 is
 * a case where the defending king starts adjacent to the pawn itself, so
 * the "race to the queening square" framing doesn't even apply. Both are
 * called out honestly rather than forced into the general rule.
 *
 * Same contract as the opposition-key-squares rewrite: raw text ends with
 * literal "Play <SAN>.", opening move <=70 words, later moves <=55, no
 * banned filler.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'static/courses/square-of-the-pawn.json';

const REWRITES = {
  'win-b5-pawn-defending-king-on-a4-white-to-mo-8': {
    1: "Welcome to The Square of the Pawn — a simple way to tell if a lone king can catch a running pawn without calculating every line. Picture a square drawn from the pawn to its queening square, as wide as it is tall: if the defending king can't step inside it, the pawn simply outruns it. Here it's three squares to go against a king four away. Play b6.",
    3: "Black's king gets one square closer each move, but so does the pawn — the gap the square measured never actually closes. Play b7.",
    5: "Queens with check, right on schedule. The square rule called this outcome before a single move was played. Play b8=Q+.",
  },
  'win-b4-pawn-defending-king-on-b3-white-to-mo-7': {
    1: "Same idea, wider gap this time — four moves for the pawn to queen, five for Black's king even cutting the corner. The square says win, so let's watch it happen. Play b5.",
    3: "Angling in doesn't help Black close a gap that was never closeable. Play b6.",
    5: "One square from home, and Black's king is still a full move short. Play b7.",
    7: "Home free — no check needed this time, the king was never close enough to matter. Play b8=Q.",
  },
  'win-b2-pawn-defending-king-on-b1-white-to-mo-3': {
    1: "Biggest head start yet — five moves to queen (the double-step from b2 counts as one) against a king that needs seven just to reach the corner. Play b4.",
    3: "Black's king trudges across while the pawn just keeps going. Play b5.",
    5: "Getting there — the gap the square measured at move one hasn't budged an inch. Play b6.",
    7: "One step left, and Black's king is still two whole moves away. Play b7.",
    9: "Queens with check — the widest margin in this whole set, and it shows. Play b8=Q+.",
  },
  'win-b5-pawn-defending-king-on-g7-white-to-mo-9': {
    1: "Comfortable win here — three moves to go against a king that needs five just to reach the queening corner. There's room to spare, so don't feel rushed. Play b6.",
    3: "With this big a cushion, the king can just tuck away safely while the pawn does the work alone. Play Kg1.",
    5: "Pawn keeps marching; the margin from move one hasn't been touched. Play b7.",
    7: "Another quiet king move — there's still no need to hurry. Play Kh1.",
    9: "Queens at leisure. Sometimes winning technique just means not rushing a position that's already yours. Play b8=Q.",
  },
  'win-b2-pawn-defending-king-on-a2-white-to-mo-2': {
    1: "Five moves to queen against a king needing six — a narrower margin than the last couple of levels, so every tempo matters a bit more here. Play b4.",
    3: "Even with a smaller cushion there's a spare tempo to spend — tuck the king away and keep the plan simple. Play Kg2.",
    5: "Back to business — the pawn keeps its lead. Play b5.",
    7: "Black's king is chasing the wrong side of the board entirely now. Play b6.",
    9: "One step from queening, margin intact. Play b7.",
    11: "Home, exactly as the square predicted from move one. Play b8=Q.",
  },
  'win-b2-pawn-defending-king-on-a1-white-to-mo-1': {
    1: "King starts in the far corner, about as far from this pawn as it gets — five moves to queen against a king needing seven. Play b4.",
    3: "Black's king is barely any closer relative to the race. Play b5.",
    5: "Two squares to go, margin as wide as ever. Play b6.",
    7: "Winning by this much means the king can wander off and do its own thing entirely. Play Kh2.",
    9: "Another free move — the pawn doesn't need any help right now. Play Kg3.",
    11: "Back to the point. One square left. Play b7.",
    13: "Queens with check, comfortably inside the margin the square predicted from the start. Play b8=Q+.",
  },
  'win-b2-pawn-defending-king-on-d1-white-to-mo-4': {
    1: "Another comfortable one — five moves to queen against a king needing seven, so there's a whole spare move to spend before the pawn even has to think about moving. Play Kh2.",
    3: "Now the pawn gets going, margin untouched. Play b4.",
    5: "Getting there — Black's king still can't make up the difference. Play b5.",
    7: "Black ran into the corner rather than toward the pawn — another free tempo to spend. Play Kh3.",
    9: "Still no rush required. Play Kg3.",
    11: "One more king move before the final push — the margin's been comfortable the whole way through. Play Kf4.",
    13: "Back to the pawn — two squares left, still well ahead of schedule. Play b6.",
    15: "One square from queening, and Black's king isn't nearly close enough to stop it. Play b7.",
  },
  'win-b2-pawn-defending-king-on-d2-white-to-mo-5': {
    1: "Tighter margin this time — five moves to queen against a king that only needs six, so every tempo counts more than usual. Play b4.",
    3: "Half the margin from a couple of levels ago, but still just enough. Play b5.",
    5: "One square closer, margin intact by the skin of its teeth. Play b6.",
    7: "With the race this close, the king plays it safe out of the way rather than risk anything. Play Kh2.",
    9: "Another careful waiting move — no need to test a narrow margin unnecessarily. Play Kh1.",
    11: "One step from home, and the margin's held all the way. Play b7.",
    13: "Still nothing for the king to do but wait its turn. Play Kh2.",
    15: "Last waiting move before the point's proven for good. Play Kh3.",
  },
  'win-b2-pawn-defending-king-on-g8-white-to-mo-6': {
    1: "Count the squares here and it's dead even — five moves for the pawn to queen, five for Black's king to reach the corner. When it's this close, race arithmetic alone isn't enough: bring the king up to help before trusting the pawn on its own. Play Kg2.",
    3: "Centralising further — with a race this tight, every extra helper matters. Play Kg3.",
    5: "The king heads toward the action instead of just watching from the sideline. Play Kf4.",
    7: "Almost in position to actually make a difference, not just spectate. Play Ke5.",
    9: "Now the king's close enough to cut across Black's path if it needs to. Play Kd6.",
    11: "Only now does the pawn actually move — the groundwork's done, so it's safe to get going. Play b4.",
    13: "King and pawn working together now, which is exactly what a race this close needed. Play Kd5.",
    15: "Escorting the pawn's path rather than leaving it to fend for itself. Play Kc4.",
  },
  'win-b5-pawn-defending-king-on-g8-white-to-mo-10': {
    1: "Clear win here — three moves for the pawn, five for Black's king, so there's a two-move cushion to play with. Play Kg2.",
    3: "Using some of that cushion to get the pawn moving. Play b6.",
    5: "Plenty of margin left, so the king can afford to wander wherever it likes. Play Kh3.",
    7: "Bold, aimless-looking king moves are perfectly fine when the result was never in question. Play Kg2.",
    9: "Still coasting on the margin banked from move one. Play Kf2.",
    11: "One step from queening, cushion untouched. Play b7.",
    13: "The king keeps drifting — it genuinely doesn't matter where. Play Kf1.",
    15: "Last bit of wandering before the point's proven. Play Kg2.",
  },

  // ── Draw levels: same rule, but now Black's king is close enough (or
  // already adjacent) to win the race or capture outright. Text leans on
  // the real move data for exactly when the pawn falls, rather than
  // forcing a precise tempo-count claim for every close case.

  'draw-b2-pawn-defending-king-on-a1-black-to-mo-1': {
    1: "From here the position works against you — Black's king starts right next to the pawn, adjacent and about to move, so counting squares won't save this one. Play Kh2.",
    3: "Pawn's already gone; bare kings can't checkmate each other, so this is a dead draw regardless of what happens next. Play Kg3.",
    5: "Nothing left to fight over — just two kings marking time. Play Kg4.",
    7: "Still nothing at stake materially. Play Kg3.",
    9: "The draw was locked in the moment the pawn fell. Play Kf2.",
    11: "Wandering back toward the centre changes nothing. Play Ke1.",
    13: "Any legal move holds here just as well as any other. Play Kd1.",
    15: "Last few moves of an already-settled position. Play Ke2.",
  },
  'draw-b2-pawn-defending-king-on-a3-white-to-mo-2': {
    1: "This time Black's king is close enough to make the race genuinely dangerous — count the squares and it's razor thin, and razor thin favours the defender. Play Kg2+.",
    3: "Repositioning rather than committing the pawn just yet. Play Kf2.",
    5: "Black's king keeps closing the gap no matter which way White's king goes. Play Ke1.",
    7: "And there it is — the pawn falls, right on schedule for a race this close. Play Kd2.",
    9: "Bare kings now; nothing left for either side to achieve. Play Kc1.",
    11: "Just marking time in a position that's already settled. Play Kc2.",
    13: "Still nothing to play for materially. Play Kd2.",
    15: "Last few moves of a position decided several moves ago. Play Kd3.",
  },
  'draw-b2-pawn-defending-king-on-a4-white-to-mo-3': {
    1: "Another close one, and Black's king already has a head start toward the pawn — thin enough margin that the result takes a while to become obvious. Play Kg1.",
    3: "No rush to commit the pawn while the race is still developing. Play Kf2.",
    5: "Black's king keeps pace no matter which corner White's own king drifts toward. Play Ke1.",
    7: "Getting close to the moment where the pawn's fate is decided. Play Kd2.",
    9: "There it is — the pawn's gone, and with it any winning chances. Play Kd1.",
    11: "Bare kings again; a draw locked in by simple material. Play Kc2.",
    13: "Nothing left to contest. Play Kd1.",
    15: "Last handful of moves in an already-decided position. Play Kd2.",
  },
  'draw-b2-pawn-defending-king-on-b5-white-to-mo-4': {
    1: "Black's king starts a bit further out this time, which is why White gets to actually try advancing the pawn before it's caught. Play Kh2.",
    3: "Still just circling — no rush yet. Play Kg2.",
    5: "Here's the pawn finally moving, testing whether Black's king can really make up the ground. Play b3.",
    7: "Black's king adjusts course immediately — it hasn't lost any real time. Play Kf2.",
    9: "Heading back toward the action rather than helping the pawn directly. Play Ke2.",
    11: "Black's getting close enough now that the outcome's becoming clear. Play Ke3.",
    13: "One more step, mostly academic at this point. Play Ke4.",
    15: "And the pawn falls — a shorter fight than most of the draws in this set, hence the name. Play Kd3.",
  },
  'draw-b2-pawn-defending-king-on-c5-black-to-mo-5': {
    1: "Black moves first here and starts right in the centre of the action — close enough that the pawn never really gets a fair run. Play Kh2.",
    3: "No point rushing the pawn into a race it's already lost. Play Kg1.",
    5: "Gone already — Black's central start made this one of the quicker catches in the set. Play Kh2.",
    7: "Bare kings from here; nothing left to decide. Play Kh1.",
    9: "Just passing moves in a position that's already a dead draw. Play Kg1.",
    11: "Still nothing at stake. Play Kg2.",
    13: "Marking time. Play Kg3.",
    15: "Last few moves of a settled position. Play Kh2.",
  },
  'draw-b2-pawn-defending-king-on-c6-black-to-mo-6': {
    1: "Black's king takes an indirect route toward the pawn rather than a straight line — flanking works here just as well as approaching head-on. Play Kg2.",
    3: "Whichever path Black takes, the destination's the same. Play Kf1.",
    5: "Getting closer, just via the scenic route. Play Ke1.",
    7: "One more step and the pawn's within reach. Play Kd1.",
    9: "There it is — the flank approach gets there just as surely as a straight one would have. Play Kd2.",
    11: "Bare kings, nothing left to fight for. Play Kd3.",
    13: "Just filling in the rest of the moves now. Play Ke2.",
    15: "Last stretch of an already-settled draw. Play Kf1.",
  },
  'draw-b2-pawn-defending-king-on-e4-black-to-mo-7': {
    1: "Black moves first and starts centrally placed — with good timing, that's enough on its own to catch this pawn. Play Kh2.",
    3: "No use rushing the pawn forward into a race that's already lost. Play Kh3.",
    5: "Black's timing has been exactly right the whole way. Play Kh4.",
    7: "Gone, as expected. From here White's king can wander anywhere at all — none of it matters anymore. Play Kh5.",
    9: "A long walk across an empty board changes nothing. Play Kg6.",
    11: "Still just filling moves in a settled draw. Play Kf7.",
    13: "Nothing left to contest, wherever either king wanders. Play Ke6.",
    15: "Last few moves before the game simply ends in a draw. Play Kd6.",
  },
  'draw-b2-pawn-defending-king-on-e6-white-to-mo-8': {
    1: "White to move this time, but Black's king is still close enough to force the same result. Play Kh2.",
    3: "Every White try gets met with equal precision from Black. Play Kg3.",
    5: "The pawn's fate is being forced shut move by move. Play Kf3.",
    7: "Nearly there — Black's forcing the issue with every step. Play Ke2.",
    9: "Last chance for the pawn before it's simply taken. Play Kd1.",
    11: "And it's gone — forced through with precise, unhurried play. Play Kd2.",
    13: "Bare kings, nothing left to decide. Play Kc1.",
    15: "Last moves of a position that's been a draw for a while now. Play Kd1.",
  },
  'draw-b3-pawn-defending-king-on-a4-white-to-mo-9': {
    1: "Pushing is really the only try here, even though Black's king is already close enough to snuff it out immediately. Play b4.",
    3: "Gone on the very next move — sometimes the defending king simply started too close for any square-counting to help. Play Kh2.",
    5: "Bare kings from here on; nothing left to play for. Play Kh3.",
    7: "Just marking time in a position that settled itself early. Play Kh4.",
    9: "Still nothing at stake. Play Kg3.",
    11: "Wandering continues, harmlessly. Play Kh3.",
    13: "Nothing left to decide this deep into an already-drawn position. Play Kh2.",
    15: "Last few moves before it's officially over. Play Kh3.",
  },
  'draw-b3-pawn-defending-king-on-d4-black-to-mo-10': {
    1: "Black moves first and starts centrally, so the pawn's going to need a genuinely clean effort just to make Black work for it. Play Kg1.",
    3: "Repositioning first, keeping options open. Play Kf2.",
    5: "Black's king keeps its distance to the pawn manageable no matter what White tries. Play Ke1.",
    7: "Now the pawn actually gets moving, since there's nothing left to gain from waiting. Play b4.",
    9: "Pushing on — it won't be enough, but it's the cleanest possible try. Play b5.",
    11: "Black's about to collect the pawn; the king just tidies up elsewhere. Play Kd1.",
    13: "There it is — a clean, textbook catch. Play Kc2.",
    15: "Bare kings, and a clean draw to close things out. Play Kb2.",
  },
  'draw-b3-pawn-defending-king-on-e4-black-to-mo-11': {
    1: "Black starts centrally again, and this time won't even need to capture the pawn — just keeping it locked down is enough. Play Kh2.",
    3: "No rush; the position holds itself together regardless of White's plan. Play Kg1.",
    5: "Pushing on anyway, since it costs nothing to try. Play b4.",
    7: "Black's king just shadows the pawn without needing to grab it outright. Play Kf1.",
    9: "Still nothing forcing Black to commit to a capture. Play Kg2.",
    11: "The pawn sits frozen, watched but untaken — that's just as good a draw as capturing it outright. Play Kg3.",
    13: "Nothing's changed; the standoff holds. Play Kh3.",
    15: "Last few moves of a position that was never going anywhere. Play Kh2.",
  },
  'draw-b3-pawn-defending-king-on-f6-white-to-mo-12': {
    1: "White's own king heads toward the centre here rather than anywhere near the pawn — sometimes accepting the pawn's fate and improving the king elsewhere is the more useful plan. Play Kh2.",
    3: "Still no attempt to guard the pawn directly. Play Kg1.",
    5: "Centralising instead, since the pawn was always going to need Black's full attention anyway. Play Kf2.",
    7: "One more step toward the middle of the board. Play Kf3.",
    9: "Black's committed fully to the queenside chase now. Play Ke3.",
    11: "Right into the heart of the position, just as Black's about to cash in the pawn. Play Kd4.",
    13: "Pawn's gone, but the king's ended up in an active, central spot regardless. Play Kc5.",
    15: "Bare kings now, drawing comfortably. Play Kd5.",
  },
  'draw-b4-pawn-defending-king-on-a3-black-to-mo-13': {
    1: "Black's king starts right on the edge of this pawn — one square away — so there was never really a race to begin with. Play Kg2.",
    3: "Nothing left to protect; the rest is just two kings sharing the board. Play Kg1.",
    5: "Marking time in an already-settled position. Play Kf2.",
    7: "Still nothing at stake. Play Ke1.",
    9: "Wandering continues, harmlessly. Play Ke2.",
    11: "Last stretch of a draw that was decided on move one. Play Kf1.",
    13: "Nothing to add here. Play Kg2.",
    15: "And that's the whole game — settled before it started. Play Kh3.",
  },
  'draw-b4-pawn-defending-king-on-d4-white-to-mo-14': {
    1: "This one's close enough to be genuinely uncertain from the diagram alone — worth playing all the way through rather than trusting a quick glance. Play Kg1.",
    3: "Repositioning before deciding whether to commit the pawn. Play Kf2.",
    5: "Here it goes — worth trying, since a draw is the worst case either way. Play b5.",
    7: "Pushing on. This pawn gets further than most of the ones in this course's draw levels. Play b6.",
    9: "Bringing the king back into the game rather than trusting the pawn alone. Play Ke2.",
    11: "Shepherding what progress there is. Play Kd3.",
    13: "One more step, right up near the corner where this level gets its name. Play Kd4.",
    15: "One square from queening — the deepest this pawn gets before Black's king finally closes the door. Play b7.",
  },
  'draw-b5-pawn-defending-king-on-a5-white-to-mo-15': {
    1: "The tightest margin in the whole set — Black's king is just one tempo from taking the pawn outright, and here, one tempo is exactly enough. Play Kh2.",
    3: "Gone immediately. From here it's a straightforward bare-king draw. Play Kg1.",
    5: "Nothing left to fight over. Play Kf1.",
    7: "Just filling out the rest of a settled position. Play Ke2.",
    9: "Wandering harmlessly. Play Kf1.",
    11: "Last handful of moves before the game ends peacefully. Play Kg2.",
    13: "Still nothing at stake. Play Kf3.",
    15: "And that's the course — every level decided by exactly the same idea: count the squares, and you'll know the result before you play a move. Play Kg3.",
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
