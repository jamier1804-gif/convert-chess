#!/usr/bin/env node
/**
 * Zero-API coach-text writer for every course that still has empty player
 * steps. Strategic copy is course-specific; move-purpose copy is derived from
 * the verified FEN and move with chess.js. Existing hand-written text is never
 * overwritten.
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const COURSE_DIR = 'static/courses';

const LESSON = {
  'square-of-the-pawn': {
    joke: "Good news: no ten-move calculation required. We're drawing an imaginary square instead — chess finally discovered geometry.",
    plans: [
      'Judge the pawn race before committing the king.',
      'Keep checking whether the king can enter the pawn’s square in time.',
      'Tempo matters here: one move decides whether the pawn is caught or gone forever.',
    ],
  },
  triangulation: {
    joke: "The goal is wonderfully strange: take three moves to reach a square you could reach in one. Efficiency has left the building.",
    plans: [
      'Use the triangle to lose a tempo and return with the move handed to the opponent.',
      'Preserve the pawn structure while forcing the opposing king to commit first.',
      'The destination matters less than arriving there with the correct side to move.',
    ],
  },
  outflanking: {
    joke: "If the front door is guarded, stop headbutting it. We’re going around the side.",
    plans: [
      'Approach from an angle and force the defending king away from one key square.',
      'Keep the king active while changing the direction of the opposition battle.',
      'Use the extra space to slip around the defending king instead of meeting it head-on.',
    ],
  },
  'rook-pawn-exception': {
    joke: "Rook pawns are the weird cousins of pawn endings: normal rules arrive, look around, and quietly leave.",
    plans: [
      'Watch the corner — the defending king’s access to it changes the whole result.',
      'Keep enough room for the attacking king; the edge of the board steals half its routes.',
      'Do not assume opposition alone wins when the pawn lives on the outside file.',
    ],
  },
  breakthrough: {
    joke: "We’re about to give away pawns on purpose. Please enjoy the rare moment where hanging everything is the lesson.",
    plans: [
      'Use a sacrifice to drag one pawn away and create a passer on the other side.',
      'Count the pawn captures carefully — every forced recapture opens a new file.',
      'The pawn that survives matters more than the material temporarily disappearing.',
    ],
  },
  'trade-or-dont-trade': {
    joke: "Trading is easy. Knowing whether the pawn ending afterwards is brilliant or a small disaster is the actual job.",
    plans: [
      'Evaluate the king-and-pawn ending before exchanging anything.',
      'Simplify only when the resulting pawn race favours you.',
      'Keep pieces on when the trade would hand the defender an easy setup.',
    ],
  },
  'cutting-off-the-king': {
    joke: "The rook is not just a checking machine. Today it becomes a very long, very annoying fence.",
    plans: [
      'Use the rook to deny a rank or file and keep the defending king away.',
      'Improve the king while the rook maintains the barrier.',
      'Do not release the cut-off until the pawn and king are ready to advance.',
    ],
  },
  'rook-behind-the-passed-pawn': {
    joke: "Rooks belong behind passed pawns. Yes, even when another square looks shinier. Especially then.",
    plans: [
      'Stay behind the passer so every pawn move increases the rook’s power.',
      'Use checking distance and activity instead of tying the rook down in front.',
      'Keep the rook active while the king handles the close-range work.',
    ],
  },
  'lucena-position': {
    joke: "Welcome to Lucena: your pawn is one step from glory and the enemy rook has decided to become a professional nuisance.",
    plans: [
      'Cut off the king, bring your own king out, then build the rook bridge.',
      'Use the rook as a shield so side checks cannot chase the king forever.',
      'Keep the pawn protected while creating cover for the king’s escape.',
    ],
  },
  'philidor-position': {
    joke: "You’re down a pawn, but this defence is so reliable it has survived several centuries of people trying to ruin it.",
    plans: [
      'Hold the third rank until the pawn advances, then switch to checks from behind.',
      'Keep the attacking king from finding shelter in front of its pawn.',
      'Do not become passive too early; checking distance is the whole defence.',
    ],
  },
  'vancura-position': {
    joke: "The rook pawn looks terrifying, but Vancura has a deeply irritating answer: sideways checks forever.",
    plans: [
      'Check from the side while preventing the attacking rook from providing shelter.',
      'Keep enough distance for repeated checks and watch the back-rank mating ideas.',
      'Attack the pawn from the side so the king cannot hide and make progress.',
    ],
  },
  'short-side-defense': {
    joke: "Rook endings have a long side and a short side. Naturally, choosing the wrong one makes everything miserable.",
    plans: [
      'Place the king on the short side and leave the rook room to check from the long side.',
      'Preserve checking distance instead of drifting into passive defence.',
      'Keep the rook active and force the attacking king to search for shelter.',
    ],
  },
  'bishop-knight-mate': {
    joke: "Yes, bishop and knight can force mate. No, they will not make it look easy unless we give them very specific instructions.",
    plans: [
      'Coordinate the king and minor pieces to shrink the defender’s box.',
      'Drive the king toward the corner controlled by the bishop.',
      'Keep the knight close enough to cover the escape squares the bishop misses.',
    ],
  },
  'knight-vs-pawns': {
    joke: "The knight is about to fight several pawns at once, armed with excellent blockades and absolutely no ability to hurry.",
    plans: [
      'Blockade the most dangerous pawn before hunting the others.',
      'Keep the knight close to the promotion squares and watch every pawn tempo.',
      'Use forks and rerouting squares to make one knight cover several threats.',
    ],
  },
  'bishop-vs-pawns': {
    joke: "One bishop, several pawns, and a strict colour preference. Let’s make that long diagonal earn its keep.",
    plans: [
      'Control the promotion route from a distance and force the pawns onto vulnerable squares.',
      'Keep the bishop on the diagonal that restrains the most dangerous passer.',
      'Use the king for the squares the bishop’s colour can never cover.',
    ],
  },
  'wrong-bishop': {
    joke: "You have a bishop and an extra pawn. Lovely. Unfortunately, the bishop has brought the wrong colour to the corner.",
    plans: [
      'Recognise when the defending king can sit in the promotion corner forever.',
      'Keep the king near the corner; the wrong-coloured bishop cannot drive it away.',
      'Do not confuse extra material with progress when the promotion square is untouchable.',
    ],
  },
  'opposite-bishops': {
    joke: "The bishops live on different colours and may never meet. Very peaceful for them; deeply annoying for anyone trying to win.",
    plans: [
      'Build a blockade on the colour the attacking bishop cannot challenge.',
      'Keep the defending king and bishop tied to complementary colour complexes.',
      'Trade pawns where possible; the remaining bishop can hold more than the material count suggests.',
    ],
  },
  'bishop-vs-knight': {
    joke: "Long-range bishop versus short-range knight: one wants an open motorway, the other wants a cosy outpost and no surprises.",
    plans: [
      'Shape the pawn structure to favour the minor piece you own.',
      'Improve the king while restricting the opposing minor piece’s best squares.',
      'Use the bishop’s range or the knight’s blockade according to the position in front of you.',
    ],
  },
  'minor-piece-pawn-vs-minor': {
    joke: "One extra pawn sounds simple until both minor pieces start causing problems from completely different directions.",
    plans: [
      'Coordinate king, pawn, and minor piece before trying to force promotion.',
      'Restrict the defender’s sacrifice and blockade ideas.',
      'Advance only when the pawn remains supported and the promotion route stays controlled.',
    ],
  },
  'queen-vs-pawn-7th': {
    joke: "The pawn is one step from promotion, so naturally the queen has to prove she can handle one tiny piece without stalemating anybody.",
    plans: [
      'Use checks to force the king in front of its pawn, then bring your king closer.',
      'Leave the defending king a legal move; accidental stalemate is not the glamorous finish we want.',
      'Keep checking from the right distance until the pawn can be collected safely.',
    ],
  },
  'queen-vs-rook': {
    joke: "The queen should win, but the rook has checks, forks, and several cheap stalemate tricks. So, annoyingly, we still need technique.",
    plans: [
      'Coordinate queen and king to reduce the rook’s checking distance.',
      'Drive the defending king toward the edge without allowing a perpetual-check setup.',
      'Use forks and mating threats until the rook is forced to separate from its king.',
    ],
  },
  'stalemate-perpetual': {
    joke: "Material says you should lose. The position says you can be incredibly annoying instead. We’re listening to the position.",
    plans: [
      'Look for perpetual checks, stalemate nets, and ways to remove your own legal moves.',
      'Keep the enemy king exposed enough that the checks cannot be escaped safely.',
      'When direct defence fails, aim for a position where the opponent cannot actually finish the win.',
    ],
  },
  'queen-pawn-vs-queen': {
    joke: "Two queens and one extra pawn: otherwise known as checking season, with a small chance of promotion somewhere in the distance.",
    plans: [
      'Shield the king from checks while keeping the pawn’s promotion threat alive.',
      'Trade queens only after checking the resulting pawn ending.',
      'Use forcing checks to improve the king or escort the pawn without losing control.',
    ],
  },
  'rook-vs-bishop': {
    joke: "The rook has more points. The bishop does not care about your spreadsheet and would quite like to build a fortress.",
    plans: [
      'Separate the bishop from its king before trying to win it.',
      'Use the rook to restrict the king while your own king approaches.',
      'Watch the corner colour; it decides whether the defender has a fortress or a trap.',
    ],
  },
  'rook-vs-knight': {
    joke: "The rook is faster, the knight is stranger, and the entire ending depends on whether that knight can stay beside its king.",
    plans: [
      'Cut the knight away from its king and take away its safe squares.',
      'Use rook checks to improve the king without letting the knight fork everything.',
      'Keep the rook active until the knight is pinned, trapped, or forced loose.',
    ],
  },
};

const ACTION = {
  k: [
    'Bring the king closer; endgames are much easier when the strongest short-range piece actually joins in.',
    'Improve the king and tighten the position one square at a time.',
    'Use the king to take away space before asking the other pieces to finish the job.',
    'Step into the action while keeping the important pieces and pawns supported.',
  ],
  q: [
    'Reposition the queen so the next check or restriction comes with better coordination.',
    'Use the queen’s range to tighten the net without allowing counterplay.',
    'Keep the queen active and make the defender answer threats instead of creating their own.',
    'Improve the queen with tempo and reduce the defender’s useful squares.',
  ],
  r: [
    'Activate the rook; passive rooks are just expensive spectators.',
    'Use the rook’s range to cut off space and keep the opponent tied down.',
    'Reposition the rook while preserving checks and distance.',
    'Keep the rook active so the defender never gets a free move to reorganise.',
  ],
  b: [
    'Reset the bishop on a diagonal that matters and keep its long-range control intact.',
    'Improve the bishop without abandoning the colour complex we need to control.',
    'Use the bishop’s range to cover the key route from a safe distance.',
    'Keep the bishop active and make every diagonal do more than one job.',
  ],
  n: [
    'Reroute the knight toward a useful blockade or fork — preferably before the pawns become too fast.',
    'Improve the knight and take away the defender’s next comfortable square.',
    'Use the knight’s jump to cover several threats at once.',
    'Bring the knight closer to the action; rim tourism can wait.',
  ],
  p: [
    'Advance the pawn while the pieces still support its route.',
    'Push the passer and make the promotion threat a little less theoretical.',
    'Gain a rank with the pawn, but keep the escort close.',
    'Move the pawn while the defender is tied to stopping it.',
  ],
};

const CAPTURE = [
  'Take the loose material and simplify the job — free pieces rarely improve with age.',
  'Make the capture and remove one of the defender’s useful resources.',
  'Cash in the tactical opportunity before returning to the main endgame plan.',
  'Remove the blocker; the position becomes much easier once that piece is gone.',
];
const CHECK = [
  'Give check and make the king move before it can organise any counterplay.',
  'Use the check to gain a tempo and tighten the net.',
  'Force the king to answer now; the rest of the plan can continue afterwards.',
  'Check first. When the king has to respond, the defender does not get a useful move of their own.',
];
const MATE = [
  'The escape squares are gone and the pieces are finally coordinated. Finish the job.',
  'No more setup required — the king is boxed in and mate is ready.',
  'The net is closed. Deliver checkmate before the defender invents any last-second nonsense.',
];
const PROMOTE = [
  'The pawn survived the journey. Promote it and collect the world’s most deserved upgrade.',
  'The promotion square is ready, so turn the pawn into something much less subtle.',
  'Cash in the passer now — it has done enough walking for one lesson.',
];

const pick = (items, seed) => items[Math.abs(seed) % items.length];

function classify(step) {
  const chess = new Chess(step.fenBefore);
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const piece = chess.get(from)?.type;
  const move = chess.move({ from, to, promotion: step.moveUci[4] ?? 'q' });
  if (!move || !piece) throw new Error(`Illegal shipped move ${step.moveUci} at ply ${step.ply}`);
  return {
    piece,
    capture: Boolean(move.captured),
    check: step.moveSan.includes('+') || step.moveSan.includes('#'),
    mate: step.moveSan.includes('#'),
    promotion: step.moveSan.includes('='),
  };
}

function actionFor(step, seed) {
  const move = classify(step);
  if (move.mate) return pick(MATE, seed);
  if (move.promotion) return pick(PROMOTE, seed);
  if (move.capture) return pick(CAPTURE, seed);
  if (move.check) return pick(CHECK, seed);
  return pick(ACTION[move.piece] ?? ACTION.k, seed);
}

let totalWritten = 0;
for (const filename of readdirSync(COURSE_DIR).filter((name) => name.endsWith('.json')).sort()) {
  const path = `${COURSE_DIR}/${filename}`;
  const course = JSON.parse(readFileSync(path, 'utf8'));
  const lesson = LESSON[course.id];
  if (!lesson) continue; // Opposition has its own more detailed writer.
  let courseWritten = 0;

  for (let lineIndex = 0; lineIndex < course.lines.length; lineIndex++) {
    const line = course.lines[lineIndex];
    const playerSteps = line.mainLine.filter((step) => step.mover === 'white');
    for (let moveIndex = 0; moveIndex < playerSteps.length; moveIndex++) {
      const step = playerSteps[moveIndex];
      if (step.coachText) continue;
      const seed = lineIndex * 37 + moveIndex * 11 + step.ply;
      const parts = [];
      if (moveIndex === 0) parts.push(`Alright, ${course.title}. ${lesson.joke}`);
      parts.push(pick(lesson.plans, lineIndex + moveIndex));
      parts.push(actionFor(step, seed));
      step.coachText = `${parts.join(' ')}\n\nPlay ${step.moveSan}.`;
      courseWritten++;
      totalWritten++;
    }
  }

  if (courseWritten) {
    writeFileSync(path, `${JSON.stringify(course, null, 2)}\n`);
    console.log(`${course.id}: ${courseWritten}`);
  }
}

console.log(`Wrote ${totalWritten} local coach bubbles.`);
