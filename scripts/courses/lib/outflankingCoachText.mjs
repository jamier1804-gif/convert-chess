import { Chess } from 'chess.js';

// Regenerates coachText for every Outflanking line. The course shipped with
// two flavours of repetitive filler: a rotating four-template pool that
// ignored the board almost entirely ("Keep the king active while changing
// the direction of the opposition battle."), and an even more generic
// "After Black's reply, reassess the same plan before moving." wrapper that
// covered the large majority of the 286 White-move steps. Both get replaced
// here with phase-aware, position-specific prose built from independently
// re-derived board facts. checkpointId (approach / outflank / escort /
// promote) is computed by outflankingPedagogy.mjs and trusted to say WHICH
// ply is which phase, but every claim this module makes about the board —
// the outflanking square, the file-distance gained, which king is where —
// is recomputed fresh from the FEN on that specific ply, never read off the
// checkpoint label or trusted from a prior pass.

const FILES = 'abcdefgh';

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

function fileOf(square) {
  return FILES.indexOf(square[0]);
}

function rankOf(square) {
  return Number(square[1]);
}

function chebyshevDistance(a, b) {
  return Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal outflanking move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

function pick(pool, seed) {
  return pool[seed % pool.length];
}

// --- Independent re-derivation of an 'outflank' ply's claim: the king
// genuinely moved further from the pawn's own file than it stood on the
// immediately preceding ply. Mirrors outflankingPedagogy.mjs's own
// widening-detector in spirit, but recomputes fresh from this specific
// ply's FENs rather than trusting checkpointId or the running max it
// tracked across the whole line.
function describeOutflankStep(step, pawnFile) {
  const before = new Chess(step.fenBefore);
  const after = new Chess(step.fenAfter);
  const kingBefore = findPiece(before, 'k', 'w');
  const kingAfter = findPiece(after, 'k', 'w');
  const blackKing = findPiece(before, 'k', 'b');
  if (kingBefore === kingAfter) {
    throw new Error(`outflank ply ${step.ply} is not a king move`);
  }
  const offsetBefore = Math.abs(fileOf(kingBefore) - pawnFile);
  const offsetAfter = Math.abs(fileOf(kingAfter) - pawnFile);
  if (offsetAfter <= offsetBefore) {
    throw new Error(`outflank ply ${step.ply} does not widen the king's distance from the pawn's file`);
  }
  return { to: kingAfter, from: kingBefore, offset: offsetAfter, blackKing, pawnFile: FILES[pawnFile] };
}

const OUTFLANK_TEMPLATES = [
  ({ to, offset, blackKing }) =>
    `Now go around: ${to} puts the king ${offset} file${offset === 1 ? '' : 's'} from the pawn, past Black's king on ${blackKing} instead of straight through it.`,
  ({ to, blackKing }) =>
    `That's the outflank — ${to} slides the king wide of ${blackKing}. Black's king can't block a side it isn't standing on.`,
  ({ to, offset, pawnFile }) =>
    `${to} widens the gap: ${offset} file${offset === 1 ? '' : 's'} off the ${pawnFile}-file now. That's the detour that gets a blocked king around.`,
  ({ to, blackKing }) =>
    `Sidestep to ${to}. Black's king on ${blackKing} can only cover one flank at a time, and this is the move that makes it pick.`,
  ({ to, offset, blackKing }) =>
    `Further around: ${to}, ${offset} file${offset === 1 ? '' : 's'} from the pawn's own file, leaving Black's king on ${blackKing} to cover ground it won't reach in time.`,
  ({ to, from }) =>
    `${from} to ${to} — not a step toward Black's king, a step past it. That's what makes it an outflanking move rather than a plain approach.`,
];

const APPROACH_KING_TEMPLATES = [
  ({ to, blackKing }) => `Improve the king to ${to} — Black's king on ${blackKing} is still holding the front door, so there's no rush to commit to a side yet.`,
  ({ to, dist }) => `King to ${to}, ${dist} square${dist === 1 ? '' : 's'} of ground left before the real decision arrives.`,
  ({ to, blackKing }) => `Step to ${to}, keeping contact with Black's king on ${blackKing} while the position is still deciding which flank matters.`,
  ({ to }) => `Bring the king across to ${to}. Nothing forcing yet — just narrowing the options before the outflank is needed.`,
  ({ to, blackKing }) => `Over to ${to}. Black's king on ${blackKing} is blocking cleanly for now, so keep closing before choosing a side to go around.`,
  ({ to }) => `Another quiet king move to ${to} — the sort that looks routine until the side-step it's setting up.`,
];

const APPROACH_PAWN_TEMPLATES = [
  ({ to }) => `The pawn advances to ${to} while the king is still free to manoeuvre — free progress, no risk yet.`,
  ({ to }) => `Push to ${to}. The king hasn't had to pick a side to go around yet, so the pawn can bank the square now.`,
  ({ to }) => `Pawn to ${to}, banking a rank while Black's king is occupied holding the block.`,
];

const ESCORT_CUTBACK_TEMPLATES = [
  ({ to }) => `Cutting back to ${to}, now that the outflank has done its job — the king comes back in to finish the escort.`,
  ({ to }) => `Back toward the centre with ${to}. The detour worked; there's no more need to stay wide of the pawn's file.`,
  ({ to }) => `${to} brings the king back in. Going around was only ever a means to this — now it's a straight escort.`,
];

const ESCORT_HOLD_TEMPLATES = [
  ({ to }) => `${to} holds the ground the outflank just won — no need to come all the way back to the pawn's file to escort it home.`,
  ({ to }) => `King to ${to}. The flanking step already did its job; this just keeps the escort moving.`,
];

const ESCORT_KING_TEMPLATES = [
  ({ to, pawn }) => `Escort duty: king to ${to}, shepherding the pawn on ${pawn} the rest of the way home.`,
  ({ to, pawn }) => `King to ${to}, clearing the road for the pawn on ${pawn}.`,
  ({ to }) => `With the flanking manoeuvre behind it, the king walks to ${to} — Black's king has nothing left to contest.`,
  ({ to, pawn }) => `Step to ${to}, staying close enough to protect the pawn on ${pawn} for the rest of its march.`,
  ({ to }) => `Onward to ${to}. This is just technique now — the outflank already won the race.`,
  ({ to, pawn }) => `King to ${to}, keeping ahead of Black's king so the pawn on ${pawn} never has to worry about it.`,
  ({ to, blackKing }) => `Over to ${to}. Black's king on ${blackKing} can watch, but it can't catch up from there.`,
  ({ to, pawn }) => `Bring the king to ${to} — every step now is about clearing squares for the pawn on ${pawn}.`,
  ({ to }) => `${to}. No more decisions to make here, just walking the win in.`,
  ({ to, pawn }) => `Keep the king moving to ${to}, staying between Black's king and the pawn on ${pawn}.`,
  ({ to, blackKing }) => `King to ${to}, tightening the net around Black's king on ${blackKing} while the pawn finishes its march.`,
  ({ to }) => `Another step to ${to}. The hard decision is behind you; this is just seeing it through.`,
  ({ to, pawn }) => `${to} keeps the king in escort range of the pawn on ${pawn} — nothing fancy needed anymore.`,
  ({ to }) => `March on to ${to}. Black's king has no way back into this game.`,
];

const ESCORT_PAWN_TEMPLATES = [
  ({ to }) => `Pawn to ${to} — the king cleared the way, so it can simply walk forward.`,
  ({ to }) => `Push to ${to}. Black's king lost the race around the side and has nothing left to hold this back with.`,
  ({ to }) => `The pawn advances to ${to}, one step closer to promoting under full escort.`,
];

function promotionText(move) {
  const isCheck = move.san.includes('+');
  const checkClause = isCheck ? ', with check' : '';
  return `The pawn queens on ${move.to}${checkClause} — the outflank cleared the road, and this is the payoff.`;
}

function firstMoveText({ courseFirstLine, blackKing, pawnBefore, startsAlreadyOutflanked }) {
  if (courseFirstLine) {
    return (
      "Welcome to Outflanking — when the defending king blocks the direct route, go around it: step to the side so " +
      `it can't cover both flanks. Pawn on ${pawnBefore}, Black's king on ${blackKing}.`
    );
  }
  if (startsAlreadyOutflanked) {
    return `This one starts past the hard part — the king is already round the side of Black's king on ${blackKing}, so it's straight into escorting the pawn home.`;
  }
  return `Black's king on ${blackKing} is holding the block for now, so expect a side-step before this one resolves.`;
}

export function moveExplanation({ step, index, whiteSteps, courseFirstLine, categoryCounters, pawnFile }) {
  const move = playedMove(step);
  const before = new Chess(step.fenBefore);
  const blackKingBefore = findPiece(before, 'k', 'b');
  const pawnBefore = findPiece(before, 'p', 'w');

  let body;

  if (step.checkpointId === 'promote') {
    body = promotionText(move);
  } else if (step.checkpointId === 'outflank') {
    const info = describeOutflankStep(step, pawnFile);
    body = pick(OUTFLANK_TEMPLATES, categoryCounters.outflank++)(info);
  } else if (move.piece === 'p') {
    const isEscort = step.checkpointId === 'escort';
    const pool = isEscort ? ESCORT_PAWN_TEMPLATES : APPROACH_PAWN_TEMPLATES;
    const seed = isEscort ? categoryCounters.escortPawn++ : categoryCounters.approachPawn++;
    body = pick(pool, seed)({ to: move.to });
  } else {
    const isEscort = step.checkpointId === 'escort';
    const previousWasOutflank = index > 0 && whiteSteps[index - 1].checkpointId === 'outflank';
    if (isEscort && previousWasOutflank) {
      const kingBefore = findPiece(before, 'k', 'w');
      const kingAfter = findPiece(new Chess(step.fenAfter), 'k', 'w');
      const offsetBefore = Math.abs(fileOf(kingBefore) - pawnFile);
      const offsetAfter = Math.abs(fileOf(kingAfter) - pawnFile);
      const pool = offsetAfter < offsetBefore ? ESCORT_CUTBACK_TEMPLATES : ESCORT_HOLD_TEMPLATES;
      body = pick(pool, categoryCounters.escortTransition++)({ to: move.to });
    } else {
      const dist = chebyshevDistance(move.to, blackKingBefore);
      const pool = isEscort ? ESCORT_KING_TEMPLATES : APPROACH_KING_TEMPLATES;
      const seed = isEscort ? categoryCounters.escortKing++ : categoryCounters.approachKing++;
      body = pick(pool, seed)({ to: move.to, blackKing: blackKingBefore, dist, pawn: pawnBefore });
    }
  }

  if (index === 0) {
    const intro = firstMoveText({
      courseFirstLine,
      blackKing: blackKingBefore,
      pawnBefore,
      startsAlreadyOutflanked: step.checkpointId === 'escort',
    });
    return `${intro} ${body} Play ${step.moveSan}.`;
  }

  return `${body} Play ${step.moveSan}.`;
}

export function generateOutflankingCoachText(course, lineIds) {
  const targetIds = new Set(lineIds);
  for (const [lineIndex, line] of course.lines.entries()) {
    if (!targetIds.has(line.id)) continue;
    const start = new Chess(line.startFen);
    const pawnSquare = findPiece(start, 'p', 'w');
    if (!pawnSquare) throw new Error(`${line.id} has no white pawn`);
    const pawnFile = fileOf(pawnSquare);

    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    const categoryCounters = {
      approachKing: 0,
      approachPawn: 0,
      escortKing: 0,
      escortPawn: 0,
      escortTransition: 0,
      outflank: 0,
    };
    whiteSteps.forEach((step, index) => {
      step.coachText = moveExplanation({
        step,
        index,
        whiteSteps,
        courseFirstLine: lineIndex === 0,
        categoryCounters,
        pawnFile,
      });
    });
  }
  return course;
}
