#!/usr/bin/env node
/**
 * Builds the beginner course that teaches every attacking material set used
 * by Mate Rush. The teaching lines are authored around repeatable beginner
 * methods rather than shortest-mate engine play, then every ply is checked
 * against the local Syzygy tables so the win is never thrown away.
 */

import { Chess } from 'chess.js';
import { setTablebaseBackend, tablebase, quitTablebase, saveTbCache } from './lib/tablebase.mjs';
import { buildCourseJson, writeCourseJson, writeCourseReviewReport } from './output.mjs';
import { applyFunnyCopy } from './lib/funnyCopy.mjs';

setTablebaseBackend('local');

const SETUPS = [
  {
    id: 'queen-shrink-the-box',
    name: 'Queen Mate — Build the Box',
    material: 'queen',
    startFen: '8/8/3k4/8/8/8/8/K3Q3 w - - 0 1',
    summary: 'Build a box with the queen, shrink it around the bare king, then bring your king up to finish.',
    note: 'The complete queen-mate method from an open board: box, shrink, freeze the queen, approach, and mate without stalemating.',
    moves: ['e1e4', 'd6c7', 'e4d5', 'c7b8', 'd5d7', 'b8a8', 'a1a2', 'a8b8', 'a2a3', 'b8a8', 'a3a4', 'a8b8', 'a4a5', 'b8a8', 'a5b6', 'a8b8', 'd7b7'],
    completion: "GG. That's queen checkmate.\n\nThe strategy is simple: trap their king with your queen, shrink the box until they have barely any space left, then STOP moving the queen before you accidentally stalemate.\n\nBring your king over to protect the mating square and finish the job.\n\nQueen did 99% of the work. King showed up for the group project presentation and took half the credit.",
    classicCompletion: 'Checkmate.\n\nBox the king in, shrink the box, freeze the queen, bring your king, then mate.',
    classicCoaching: [
      'First build the box: place the queen a knight’s move from the bare king, so her lines fence it in.\n\nPlay {move}.',
      'Copy the king’s step with your queen.\n\nKeeping that knight’s-move spacing makes the box smaller without exposing the queen.\n\nPlay {move}.',
      'Shrink the box one final time.\n\nThe king will be limited to two edge squares; after this, freeze the queen to avoid stalemate.\n\nPlay {move}.',
      'The queen’s job is done for now.\n\nLeave the two-square box as it is and start walking your king toward it.\n\nPlay {move}.',
      'Keep the queen still and continue the king walk.\n\nBlack can only shuffle between a8 and b8.\n\nPlay {move}.',
      'Move the king closer while the queen keeps the fence in place.\n\nPlay {move}.',
      'The box is still secure, so improve the king instead of giving a queen check.\n\nPlay {move}.',
      'Bring the king close enough to protect the mating square.\n\nFrom b6 it guards b7.\n\nPlay {move}.',
      'Now the queen can move again: your king protects her, and every escape square is covered.\n\nPlay {move}.',
    ],
    coaching: [
      "Alright, first we need to put Black's king in a box.\n\nMove your queen a knight's move away from him. Her diagonals and files will start cutting off his escape routes.\n\nWe're basically putting bro in a Minecraft world border and slowly shrinking it.\n\nPlay {move}.",
      "Black moved, so we're copying his homework.\n\nKeep your queen a knight's move away and follow him with Qd5. The box gets smaller, and he still can't touch your queen.\n\nBro's getting chased by a queen that's not even chasing him 😭\n\nPlay {move}.",
      "Qd7 leaves Black with just two squares to shuffle between.\n\nNow here's the important part: DO NOT TOUCH YOUR QUEEN AGAIN.\n\nI'm so serious. One more squeeze and you might stalemate him.\n\nWe've done all this work. We're NOT throwing the win for content 💀\n\nPlay {move}.",
      "Alright, queen's finished her shift. Black is trapped, and there's nothing else she needs to do right now.\n\nUnfortunately, our king has been on holiday this entire game.\n\nTime to get bro out of bed. Start walking him over with Ka2.\n\nPlay {move}.",
      "Yep. Still walking.\n\nKeep the queen exactly where she is. Black can only move between a8 and b8, so he's not going anywhere.\n\nMeanwhile, our king has apparently decided to commute to work on foot.\n\nPlay {move}.",
      "Ka4. Another square closer.\n\nThe queen's been holding Black hostage this whole time while our king takes the scenic route across the board.\n\nGenuinely incredible work ethic from this guy.\n\nPlay {move}.",
      "Keep moving. Ka5 gets our king closer while the queen keeps Black trapped.\n\nAnd no, we don't need to start randomly checking him.\n\nBro has TWO legal squares. He's not exactly escaping to another country 😭\n\nPlay {move}.",
      "FINALLY. OUR KING HAS ARRIVED.\n\nKb6 puts him in position to protect b7, which is exactly where our queen needs to go for checkmate.\n\nAfter travelling across half the board, unc is finally contributing to society.\n\nPlay {move}.",
      "Qb7#.\n\nOur king protects the queen, every escape square is covered, and Black has officially run out of options.\n\nBro spent the entire game trapped in a two-square apartment just to get jumped by the whole family 💀\n\nPlay {move}.",
    ],
  },
  {
    id: 'rook-build-the-barrier',
    name: 'Rook Mate — Build the Box',
    material: 'rook',
    startFen: '8/8/3k4/5R2/4K3/8/8/8 w - - 0 1',
    summary: 'Hold the rook wall, walk your king forward, and squeeze the box one rank at a time toward the board edge.',
    note: 'A full rook-mate box conversion: preserve the barrier with sideways waits, approach with the king, tighten the wall on the sixth and seventh ranks, take opposition, and mate on the back rank.',
    moves: ['f5e5', 'd6c6', 'e5d5', 'c6b6', 'e4d4', 'b6c6', 'd4c4', 'c6c7', 'c4c5', 'c7b7', 'd5d6', 'b7c7', 'c5d5', 'c7b8', 'd6d7', 'b8c8', 'd5c6', 'c8b8', 'd7c7', 'b8a8', 'c6b6', 'a8b8', 'c7c6', 'b8a8', 'c6c8'],
    completion: "GG. Rook checkmate secured.\n\nThe rook builds a wall, your king comes over to help, and together they keep shrinking the box until Black has nowhere left to go.\n\nThe trick is knowing when to push the rook forward and when to make a waiting move so Black has to give ground.\n\nAnd remember, don't let their king eat your rook. We did not spend 40 moves on this endgame just to donate the only piece that can deliver mate.\n\nUnc and his emotional support castle actually cooked. 💀",
    classicCompletion: 'Checkmate.\n\nHold the wall, bring your king, squeeze one rank at a time, and use a waiting move when the king needs to be pushed into the corner.',
    classicCoaching: [
      'Start with the rook wall.\n\nMoving sideways keeps the fifth-rank barrier intact and leaves the defender boxed above it.\n\nPlay {move}.',
      'Make another sideways rook move without releasing the wall.\n\nThis waiting move sends the king further toward the edge.\n\nPlay {move}.',
      'The rook is holding the box, so bring your king closer.\n\nYour king must do the pushing before the wall can advance safely.\n\nPlay {move}.',
      'Keep walking toward the boxed king.\n\nThe rook still stops it crossing the fifth rank.\n\nPlay {move}.',
      'Step into the opposition.\n\nYour king now takes away the forward squares and makes the defender give ground.\n\nPlay {move}.',
      'Tighten the box by raising the rook wall to the sixth rank.\n\nThe defender is now confined to the last two ranks.\n\nPlay {move}.',
      'Follow the retreating king.\n\nKeep your king close, so the rook can advance again without being chased away.\n\nPlay {move}.',
      'Raise the wall to the seventh rank.\n\nOnly the back rank remains inside the box.\n\nPlay {move}.',
      'Bring your king up behind the rook wall.\n\nTogether they stop the defender returning toward the centre.\n\nPlay {move}.',
      'Slide the rook sideways along the seventh rank.\n\nThe wall stays closed while the king is driven into the corner.\n\nPlay {move}.',
      'Take the opposition beside the corner.\n\nYour king controls a7, b7 and c7, so the defender has almost no room.\n\nPlay {move}.',
      'Your king now guards the seventh-rank exits, so drop the rook back for a waiting move.\n\nThe defender is forced into the corner.\n\nPlay {move}.',
      'Your king covers the escape squares.\n\nPut the rook on the back rank to close the last side of the box with checkmate.\n\nPlay {move}.',
    ],
    coaching: [
      "Alright, we're doing queen mate again, except our rook is slightly less talented and needs supervision.\n\nSlide it to e5. The fifth rank stays blocked, so Black's king can't cross back down.\n\nWe've officially put bro in a restricted area.\n\nPlay {move}.",
      "Now you might wanna push the rook forward and make the box smaller.\n\nYeah, don't. Not yet.\n\nJust slide to d5 and keep the wall intact. This is a waiting move, so Black has to make the next move.\n\nSometimes the best strategy is literally making it someone else's problem.\n\nPlay {move}.",
      "Our rook's doing a decent job holding Black back, but it can't do everything alone.\n\nWe need our king to get involved before we can safely push the wall forward.\n\nKd4 brings him closer.\n\nUnc's been spectating the entire game. Time to actually contribute.\n\nPlay {move}.",
      "Keep bringing our king closer with Kc4.\n\nThe rook's still blocking the fifth rank, so Black can't sneak past while we move up.\n\nWe're basically approaching bro very slowly and making it his problem.\n\nPlay {move}.",
      "Okay, now we're getting somewhere.\n\nKc5 takes the opposition. Our king controls the squares Black wants to use, forcing him to back off.\n\nTwo kings staring each other down until one has to leave.\n\nActual playground behaviour.\n\nPlay {move}.",
      "NOW we can move the rook forward.\n\nRd6 shifts the wall to the sixth rank, trapping Black on the last two ranks.\n\nBro just lost half his remaining map privileges.\n\nPlay {move}.",
      "Black retreated, so we're following him with Kd5.\n\nKeep our king close enough to support the rook when we push the wall again.\n\nThe rook's doing crowd control while our king follows behind like security.\n\nPlay {move}.",
      "Rd7. Another rank gone.\n\nBlack's now trapped on the back rank, and there's literally an entire rook preventing him from coming back down.\n\nWe're not even playing chess anymore. We're slowly uninstalling his available squares.\n\nPlay {move}.",
      "Bring our king up to c6.\n\nThe rook's holding the seventh rank, and our king helps stop Black from sneaking back towards the centre.\n\nBro's trying to find an exit and we've got two employees stationed at every door.\n\nPlay {move}.",
      "Slide the rook sideways to c7, keeping the wall intact.\n\nThis forces Black further towards the corner without giving him a chance to escape.\n\nAt this point we're just rearranging the furniture in bro's prison cell.\n\nPlay {move}.",
      "Kb6 takes the opposition near the corner.\n\nOur king now controls a7, b7 and c7, taking away the squares Black would love to escape through.\n\nImagine being a literal king and getting told where you're allowed to stand.\n\nNegative aura.\n\nPlay {move}.",
      "Now here's the funny part.\n\nOur king's covering the important escape squares, so we actually move the rook BACK to c6.\n\nWhy? It's a waiting move. Black has to move, and the only way left is into the corner.\n\nWe just gave bro the illusion of free will 💀\n\nPlay {move}.",
      "And that's checkmate.\n\nRc8#. The rook closes off the back rank while our king covers the remaining escape squares.\n\nAfter all that shuffling, Black's king has officially been cornered.\n\nBro got chased across the entire board by a castle and an unemployed pensioner.\n\nPlay {move}.",
    ],
  },
  {
    id: 'two-rook-ladder',
    name: 'Two Rooks — The Ladder Mate',
    material: 'two-rooks',
    startFen: '8/8/8/4k3/8/8/1R6/R6K w - - 0 1',
    summary: 'Alternate the rooks to close one rank at a time until the king has nowhere left to run.',
    note: 'The classic two-rook ladder used by Mate Rush, including when a rook must move out of attack.',
    moves: ['a1a4', 'e5f6', 'b2b5', 'f6e6', 'a4a6', 'e6d7', 'b5b7', 'd7c8', 'a6a7', 'c8d8', 'a7a8'],
    completion: "GG. Ladder mate completed.\n\nThe rooks took turns moving past each other, cutting off ranks until Black's king had nowhere left to go.\n\nJust remember, if the enemy king starts attacking one of your rooks, protect it or move it safely away before continuing.\n\nWe are building a ladder, not running a charity for free rooks.",
    classicCompletion: 'Checkmate.\n\nThe rooks took turns stepping past each other, one rank at a time, until the king ran out of board.\n\nIf the king attacks a rook, protect it, or move it far away along its rank, before you carry on.',
    classicCoaching: [
      'Two rooks can mate the king on their own, like climbing a ladder.\n\nOne rook holds a wall while the other steps past it to build the next one.\n\nStart with a wall on the fourth rank: the king is kept above it.\n\nPlay {move}.',
      'Black’s king stepped to f6, away from your rooks.\n\nStep the other rook up to the fifth rank: the king loses another strip of the board.\n\nPlay {move}.',
      'Black’s king moved to e6.\n\nNow the first rook climbs past the second, to the sixth rank, with check.\n\nPlay {move}.',
      'Black’s king went to d7, toward your rooks.\n\nClimb again, to the seventh rank, with check: only the back rank is left.\n\nPlay {move}.',
      'Black’s king went to c8 and attacks your rook on b7.\n\nBring the other rook beside it on the seventh rank, so each protects the other.\n\nPlay {move}.',
      'Black’s king stepped away to d8.\n\nNow the rear rook climbs to the back rank for mate, with its partner covering the seventh rank.\n\nPlay {move}.',
    ],
    coaching: [
      "Two rooks can checkmate a king without any help. Apparently teamwork is OP.\n\nThe idea is simple: one rook blocks off a rank while the other moves past it to build the next wall. Just keep climbing the ladder until Black runs out of board.\n\nStart with Ra4 to trap the king above the fourth rank.\n\nPlay {move}.",
      "Black ran to f6, thinking distance was gonna save him.\n\nCute.\n\nRb5 brings our second rook up to the fifth rank and takes away another chunk of the board.\n\nNotice how we're not actually chasing the king? We're just making everywhere else illegal.\n\nPlay {move}.",
      "Black moves to e6.\n\nNow Ra6+ brings our first rook past the second, giving check and pushing the king even further back.\n\nOne rook builds a wall, the other leapfrogs it.\n\nBro's getting speedrun to the edge of the board.\n\nPlay {move}.",
      "Black's king moved to d7, towards our rooks.\n\nBold strategy from someone with absolutely zero winning chances.\n\nRb7+ pushes up to the seventh rank, leaving Black trapped on the back rank.\n\nBro has one row left. ONE.\n\nPlay {move}.",
      "Okay, slight problem.\n\nBlack's king moved to c8 and is now attacking our rook on b7.\n\nWe are NOT donating a rook for content 💀\n\nPlay Raa7 to bring the other rook alongside it. Now they protect each other and Black can't just take one.\n\nPlay {move}.",
      "Black retreats to d8.\n\nRa8#. Our rear rook delivers checkmate while the other covers the seventh rank.\n\nTwo rooks. One ladder. Zero survivors.\n\nPlay {move}.",
    ],
  },
  {
    id: 'queen-rook-ladder',
    name: 'Queen and Rook — The Fast Ladder',
    material: 'queen-rook',
    startFen: '8/8/8/4k3/8/8/1R6/Q6K w - - 0 1',
    summary: 'Use the queen and rook as a protected ladder to drive the king straight to the edge.',
    note: 'The fastest Mate Rush material set: queen-and-rook coordination without giving either piece away.',
    moves: ['b2f2', 'e5d5', 'a1e1', 'd5c4', 'f2d2', 'c4b3', 'e1c1', 'b3b4', 'd2b2', 'b4a3', 'c1a1'],
    completion: "Checkmate. Clean work.\n\nThe queen and rook took turns cutting off files while protecting each other until Black's king had nowhere left to run.\n\nAnd our king contributed absolutely nothing.\n\nGenerational delegation skills.",
    classicCompletion: 'Checkmate.\n\nThe queen and rook took turns moving one file closer, always protecting each other, until the king hit the edge.',
    classicCoaching: [
      'Welcome to Basic Checkmating Techniques.\n\nWith a queen and a rook, you can mate the king without any help from your own king.\n\nThe two pieces take turns building walls, each one protecting the other’s next step.\n\nMove the rook to f2: it opens the queen’s diagonal with check and builds a wall on the f-file.\n\nPlay {move}.',
      'Black’s king stepped to d5.\n\nPut your queen on the e-file, next to the rook’s wall: it shuts the king out of the e-file and protects the rook.\n\nPlay {move}.',
      'Black’s king had to step back again, to c4.\n\nNow the rook jumps to the d-file, one file closer, and the queen protects it.\n\nPlay {move}.',
      'Black’s king went to b3.\n\nThe queen moves in to the c-file and protects the rook on d2.\n\nOnly the a- and b-files are left.\n\nPlay {move}.',
      'Black’s king stepped to b4.\n\nCheck from b2: the queen protects the rook, and the king is pushed onto the a-file.\n\nPlay {move}.',
      'The king is on the edge.\n\nThe queen mates from a1, with the rook covering the b-file.\n\nPlay {move}.',
    ],
    coaching: [
      "Your king can literally stay in bed for this one. Queen and rook are handling the entire checkmate themselves.\n\nThe plan is to keep boxing Black's king in, one file at a time. Your pieces take turns building walls while protecting each other.\n\nStart with Rf2+. It opens up your queen's diagonal AND gives check along the f-file.\n\nPlay {move}.",
      "Black's king ran to d5. Unfortunately for bro, we're about to make his living space even smaller.\n\nQe1 shuts down the e-file and protects our rook at the same time.\n\nQueen's doing two jobs while our king collects unemployment benefits.\n\nPlay {move}.",
      "Black retreated to c4.\n\nNow slide your rook to d2. Your queen protects it, and we've just taken away another entire file.\n\nWe're not even chasing bro anymore. We're just deleting parts of the map.\n\nPlay {move}.",
      "Black's king went to b3.\n\nQc1 puts your queen on the c-file and keeps the rook on d2 protected.\n\nThat leaves Black stuck on the a- and b-files.\n\nBro's entire kingdom is now a hallway.\n\nPlay {move}.",
      "Black went to b4. Yeah, there's not much left to work with here.\n\nRb2+ gives check, with our queen protecting the rook. Black gets pushed all the way onto the a-file.\n\nThis king has been getting evicted from every file on the board 😭\n\nPlay {move}.",
      "And that's wraps.\n\nQa1#. The queen delivers checkmate while the rook covers the b-file.\n\nBro has officially run out of map.\n\nPlay {move}.",
    ],
  },
];

function mirrorFiles(fen) {
  const [board, ...rest] = fen.split(' ');
  const mirrored = board.split('/').map((rank) => {
    const cells = [];
    for (const char of rank) {
      if (/\d/.test(char)) cells.push(...Array(Number(char)).fill(null));
      else cells.push(char);
    }
    cells.reverse();
    let out = '';
    let empty = 0;
    for (const cell of cells) {
      if (!cell) { empty++; continue; }
      if (empty) { out += empty; empty = 0; }
      out += cell;
    }
    if (empty) out += empty;
    return out;
  }).join('/');
  return [mirrored, ...rest].join(' ');
}

function coachText(setup, step, whiteMoveNumber) {
  const play = `Play ${step.san}.`;
  const authored = setup.coaching?.[whiteMoveNumber - 1];
  if (authored) return authored.replace('{move}', step.san);
  if (whiteMoveNumber === 1) return `${setup.summary} ${play}`;
  if (step.san.includes('#')) return `Every escape square is covered; this is the finish. ${play}`;
  if (step.san.includes('+')) return `Use the check to tighten the net without leaving the checking piece loose. ${play}`;
  if (step.san.startsWith('K')) return `Bring your king closer so the heavy pieces can work safely. ${play}`;
  if (setup.material === 'two-rooks') return `Keep the rooks working as a ladder, with one barrier behind the next. ${play}`;
  if (setup.material === 'queen-rook') return `Close the next rank while keeping the queen and rook coordinated. ${play}`;
  if (setup.material === 'queen') return `Make the king's box smaller, but leave it a legal square until your king is ready. ${play}`;
  return `Keep the rook protected and reduce the defender's space. ${play}`;
}

async function buildScriptedLine(setup) {
  const game = new Chess(setup.startFen);
  const steps = [];

  for (let index = 0; index < setup.moves.length; index++) {
    if (game.isGameOver()) throw new Error(`script continues after game over at ply ${index}`);
    const fenBefore = game.fen();
    const mover = game.turn() === 'w' ? 'white' : 'black';
    const position = await tablebase(fenBefore);
    const expectedCategory = mover === 'white' ? 'win' : 'loss';
    if (!position || position.category !== expectedCategory) {
      throw new Error(`script leaves the verified win at ply ${index + 1} (${position?.category ?? 'unavailable'})`);
    }

    const uci = setup.moves[index];
    const tablebaseMove = position.moves.find((move) => move.uci === uci);
    const preservesWin = mover === 'white'
      ? tablebaseMove?.category === 'loss' || tablebaseMove?.checkmate
      : tablebaseMove?.category === 'win';
    if (!tablebaseMove || !preservesWin) {
      throw new Error(`scripted move ${uci} does not preserve the forced win at ply ${index + 1}`);
    }

    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!move) throw new Error(`scripted move ${uci} is illegal at ply ${index + 1}`);
    steps.push({
      ply: index + 1,
      mover,
      uci,
      san: move.san,
      fenBefore,
      fenAfter: game.fen(),
      checkpointId: null,
      alternatives: position.moves,
    });
    process.stderr.write(`  ${index + 1}. ${mover === 'black' ? '... ' : ''}${move.san}\n`);
  }

  if (!game.isCheckmate()) throw new Error('script does not end in checkmate');
  return { steps, finalFen: game.fen() };
}

async function main() {
  const lineReports = [];

  try {
    for (const setup of SETUPS) {
      process.stderr.write(`\n--- ${setup.name} ---\n`);
      const root = await tablebase(setup.startFen);
      if (!root || root.category !== 'win') {
        lineReports.push({ ...setup, droppedReason: `start position is ${root?.category ?? 'unavailable'}` });
        continue;
      }

      try {
        const result = await buildScriptedLine(setup);
        let whiteMoveNumber = 0;
        const mainLine = result.steps.map((step) => {
          if (step.mover === 'white') whiteMoveNumber++;
          return {
            ply: step.ply,
            mover: step.mover,
            moveSan: step.san,
            moveUci: step.uci,
            fenBefore: step.fenBefore,
            fenAfter: step.fenAfter,
            ...(step.mover === 'white' ? {
              coachText: coachText(setup, step, whiteMoveNumber),
              funnyCoachText: coachText(setup, step, whiteMoveNumber),
              ...(setup.classicCoaching?.[whiteMoveNumber - 1] ? {
                classicCoachText: setup.classicCoaching[whiteMoveNumber - 1].replace('{move}', step.san),
              } : {}),
              acceptedMoves: [
                step.uci,
                ...step.alternatives
                  .filter((move) => move.category === 'loss' || move.checkmate)
                  .filter((move) => move.uci !== step.uci)
                  .map((move) => move.uci),
              ],
            } : {}),
          };
        });
        const coachTextByPly = new Map(
          mainLine.filter((step) => step.coachText).map((step) => [step.ply, step.coachText]),
        );

        lineReports.push({
          ...setup,
          startFen: setup.startFen,
          expectedResult: 'win',
          tb: { category: root.category, dtz: root.dtz },
          checkpointAchievedAtPly: {},
          facts: result.steps.map((step) => ({
            ply: step.ply,
            mover: step.mover,
            san: step.san,
            uci: step.uci,
            fenBefore: step.fenBefore,
            fenAfter: step.fenAfter,
          })),
          coachTextByPly,
          verifyResults: new Map(),
          variants: [{ fen: mirrorFiles(setup.startFen), transform: 'mirror-files' }],
          line: {
            id: setup.id,
            name: setup.name,
            techniqueSummary: setup.summary,
            ...(setup.completion ? { completionText: setup.completion } : {}),
            ...(setup.completion ? { funnyCompletionText: setup.completion } : {}),
            ...(setup.classicCompletion ? { classicCompletionText: setup.classicCompletion } : {}),
            distinctnessNote: setup.note,
            startFen: setup.startFen,
            sideToMove: 'white',
            expectedResult: 'win',
            mainLine,
            planCheckpoints: [],
            variants: [{
              id: `${setup.id}-variant-1`,
              fen: mirrorFiles(setup.startFen),
              sideToMove: 'white',
              expectedResult: 'win',
              transform: 'mirror-files',
            }],
          },
        });
      } catch (error) {
        lineReports.push({ ...setup, droppedReason: error.message });
      }
    }
  } finally {
    quitTablebase();
    saveTbCache();
  }

  // Start with the easiest coordinated-piece mates, then move into the
  // single-piece techniques where the king has to do more of the work.
  const courseOrder = [
    'queen-rook-ladder',
    'two-rook-ladder',
    'queen-shrink-the-box',
    'rook-build-the-barrier',
  ];
  const orderedReports = courseOrder
    .map((id) => lineReports.find((report) => report.id === id))
    .filter(Boolean);
  const shipped = orderedReports.filter((report) => report.line);
  const course = buildCourseJson({
    id: 'basic-checkmates',
    trackId: 'checkmates',
    title: 'Basic Checkmating Techniques',
    description: 'The full mating methods: build and shrink the box, bring your king, dodge stalemate, finish on the edge. Being a whole queen up with no mate is not the vibe.',
    lines: shipped.map((report) => report.line),
  });
  applyFunnyCopy('basic-checkmates', course);
  writeCourseJson('content/courses/basic-checkmates.json', course);
  writeCourseReviewReport('scripts/courses/reports/basic-checkmates-review.md', {
    title: 'Basic Checkmating Techniques',
    lineReports: orderedReports,
  });

  const dropped = orderedReports.filter((report) => report.droppedReason);
  process.stderr.write(`\n=== Basic Checkmating Techniques: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const report of dropped) process.stderr.write(`DROPPED: ${report.name} — ${report.droppedReason}\n`);
  if (dropped.length) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`FATAL ${error?.stack ?? error}\n`);
  quitTablebase();
  process.exit(1);
});
