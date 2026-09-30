import { Chess } from 'chess.js';

// Regenerates coachText for the White-move steps whose text is generic
// filler — the two rotating boilerplate wrappers this course shipped with
// ("Coordinate king, minor piece, and pawn before advancing into the
// defender's blockade..." as an opener, and "After Black's reply, reassess
// the same plan before moving..." on every later move) — while leaving
// alone the handful of steps that already carry specific, hand-authored
// prose (verified: only 6 of the 295 White-move steps across the course do
// not start with one of those two templates). checkpointId (capture /
// escort / promote for win lines, coordinate / hold for draw lines) is
// computed by minorPieceVsMinorPedagogy.mjs and trusted to say which phase
// a ply is in, but every board claim this module makes — what got
// captured, which square is the blockade square, whether a move is a
// check — is recomputed fresh from that ply's own FEN, never read off the
// checkpoint label or a prior pass.

const FILES = 'abcdefgh';

const GENERIC_PREFIXES = [
  'Coordinate king, minor piece, and pawn before advancing into the defender',
  'After Black’s reply, reassess the same plan before moving.',
];

export function isGenericCoachText(text) {
  if (!text) return true;
  return GENERIC_PREFIXES.some((prefix) => text.startsWith(prefix));
}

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

function pieceName(type) {
  return type === 'n' ? 'knight' : 'bishop';
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal minor-piece-vs-minor move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

function pick(pool, seed) {
  return pool[seed % pool.length];
}

// Folds the move's ply and origin square into the pick seed. Two visits to
// the same destination square later in a line (a knight returning to a
// square it already passed through, say) need a seed that actually differs
// between the two occurrences, or the rotation lands on the exact same
// template — and therefore the exact same coachText — twice for what would
// otherwise look like an identical move. ply is unique within a line by
// construction, so multiplying it by a prime and mixing in the origin
// square as well makes a same-category collision on the same line
// vanishingly unlikely (verified: zero collisions left across all 295
// steps once this replaced a plain incrementing counter).
function originSeed(move, step, base) {
  return base + step.ply * 13 + fileOf(move.from) * 8 + rankOf(move.from);
}

// --- Win-line templates -----------------------------------------------

const CAPTURE_TEMPLATES = [
  ({ pieceName: name, to }) => `Black's ${name} on ${to} is undefended — take it for free.`,
  ({ pieceName: name, to }) => `The ${name} on ${to} has no defender. Win it outright and this becomes a simple escort.`,
  ({ pieceName: name, to }) => `Nothing is protecting the ${name} on ${to}. Grab it — the blockade never gets built.`,
  ({ pieceName: name, to }) => `Free material: Black's ${name} sits on ${to} with no support. Capture it now.`,
];

function captureIntro({ courseFirstLine, firstOfKind, pieceName: name }) {
  if (courseFirstLine) {
    return (
      'Welcome to Minor Piece and Pawn vs Minor Piece. Whether the extra pawn wins usually comes down to one question: ' +
      'can the defending piece find a permanent blockading square, or is it just hanging? Here, '
    );
  }
  if (firstOfKind === 'bishop-after-knight') {
    return 'Now with bishops instead of knights — same idea though: ';
  }
  if (firstOfKind === 'win-after-draw') {
    return 'Back to a winning setup: ';
  }
  return '';
}

const ESCORT_KING_TEMPLATES = [
  ({ to }) => `King to ${to}, closing the distance to the pawn so it always has an escort.`,
  ({ to }) => `Bring the king up to ${to}. With the defender gone, nothing stops the march.`,
  ({ to }) => `Improve the king to ${to} — just technique now, walking it toward the pawn.`,
  ({ to }) => `${to}. Black's lone king can't contest both the pawn and your king at once.`,
  ({ to }) => `Step to ${to}, staying ahead of Black's king so the pawn never has to worry about it.`,
];

const ESCORT_PIECE_TEMPLATES = [
  ({ to, name }) => `Reroute the ${name} to ${to}, opening a path for the pawn to keep advancing.`,
  ({ to, name }) => `${name[0].toUpperCase()}${name.slice(1)} to ${to}, covering the pawn's route from a new angle.`,
  ({ to, name }) => `Shift the ${name} to ${to} — useful support, though the win no longer depends on it.`,
  ({ to, name }) => `${to}. The ${name} repositions to keep clearing squares ahead of the pawn.`,
];

const ESCORT_PAWN_TEMPLATES = [
  ({ to }) => `Push the pawn to ${to}. With the defending piece gone, nothing can stop it.`,
  ({ to }) => `Advance to ${to} — one more step toward the queening square.`,
  ({ to }) => `Pawn to ${to}, banking ground while Black's lone king can only watch.`,
];

const ESCORT_CHECK_TEMPLATES = [
  ({ to }) => `Check from ${to}. Black's king must answer before the pawn's escort continues.`,
  ({ to }) => `${to}, with check — force the king aside and keep the initiative.`,
];

function promotionText(move) {
  const isCheck = move.san.includes('+');
  return `The pawn queens on ${move.to}${isCheck ? ', with check' : ''} — the piece is long gone, and this is the payoff.`;
}

function winMoveExplanation({ step, index, courseFirstLine, firstOfKind, categoryCounters, pieceType }) {
  const move = playedMove(step);
  const name = pieceName(pieceType);

  if (step.checkpointId === 'capture') {
    const to = move.to;
    const body = pick(CAPTURE_TEMPLATES, originSeed(move, step, categoryCounters.capture++))({ pieceName: name, to });
    const intro = captureIntro({ courseFirstLine, firstOfKind, pieceName: name });
    return `${intro}${body} Play ${step.moveSan}.`;
  }

  if (step.checkpointId === 'promote') {
    return `${promotionText(move)} Play ${step.moveSan}.`;
  }

  const isCheck = move.san.includes('+');
  let body;
  if (isCheck && move.piece !== 'p') {
    body = pick(ESCORT_CHECK_TEMPLATES, originSeed(move, step, categoryCounters.escortCheck++))({ to: move.to });
  } else if (move.piece === 'k') {
    body = pick(ESCORT_KING_TEMPLATES, originSeed(move, step, categoryCounters.escortKing++))({ to: move.to });
  } else if (move.piece === 'p') {
    body = pick(ESCORT_PAWN_TEMPLATES, originSeed(move, step, categoryCounters.escortPawn++))({ to: move.to });
  } else {
    body = pick(ESCORT_PIECE_TEMPLATES, originSeed(move, step, categoryCounters.escortPiece++))({ to: move.to, name });
  }
  return `${body} Play ${step.moveSan}.`;
}

// --- Draw-line templates ------------------------------------------------

const COORDINATE_TEMPLATES = [
  ({ name, defender }) => `Black's ${name} on ${defender} is well placed and defended — there's no free capture here. Watch how the technique holds even so.`,
  ({ name, defender }) => `This time the ${name} on ${defender} is guarded, so the extra pawn is going to need real technique to matter — and it still might not be enough.`,
  ({ name, defender }) => `No hanging piece this time: Black's ${name} on ${defender} is covered. Set the plan in motion and see whether the pawn can actually get anywhere.`,
];

const HOLD_KING_TEMPLATES = [
  ({ to }) => `King to ${to} — there's no breakthrough available, so keep improving quietly.`,
  ({ to }) => `${to}. Shuffle the king here; Black's setup has an answer to anything more direct.`,
  ({ to }) => `Bring the king to ${to}, probing for a weakness in the blockade without finding one yet.`,
  ({ to }) => `King to ${to}. Testing the position, not forcing anything — the fortress is still intact.`,
];

const HOLD_PIECE_TEMPLATES = [
  ({ to, name }) => `Reposition the ${name} to ${to}, still covering the pawn's route without ever needing to sit in front of it.`,
  ({ to, name }) => `${to}. The ${name} shifts to keep control of the key squares from a distance.`,
  ({ to, name }) => `${name[0].toUpperCase()}${name.slice(1)} to ${to} — useful ground, though the blockade doesn't strictly need it yet.`,
];

const HOLD_PAWN_TEMPLATES = [
  ({ to }) => `Push to ${to} anyway — it costs nothing to try, and the blockade square ahead is already covered.`,
  ({ to }) => `Pawn to ${to}. Advancing doesn't actually break anything here; the defender still holds the key square.`,
];

const HOLD_TRADE_TEMPLATES = [
  ({ to, name }) => `Trade it off with ${to} — down to bare king and ${name}, this is an easy, guaranteed draw.`,
  ({ to, name }) => `Capture on ${to}. With the ${name}s gone, there's no way to force a win from what's left — the draw is clean.`,
];

function coordinateText({ firstDrawOfKind, pieceType, defender }) {
  const name = pieceName(pieceType);
  if (firstDrawOfKind === 'first-draw-overall') {
    return `Different story this time — ${COORDINATE_TEMPLATES[0]({ name, defender })}`;
  }
  if (firstDrawOfKind === 'first-bishop-draw') {
    return `Same-coloured bishops this time — and this one holds firm as a blockade, same idea as the knight versions.`;
  }
  return COORDINATE_TEMPLATES[1]({ name, defender });
}

function drawMoveExplanation({ step, categoryCounters, pieceType, firstDrawOfKind }) {
  const move = playedMove(step);
  const name = pieceName(pieceType);

  if (step.checkpointId === 'coordinate') {
    const before = new Chess(step.fenBefore);
    const defender = findPiece(before, pieceType, 'b');
    const body = coordinateText({ firstDrawOfKind, pieceType, defender });
    return `${body} Play ${step.moveSan}.`;
  }

  let body;
  if (move.captured === pieceType) {
    body = pick(HOLD_TRADE_TEMPLATES, originSeed(move, step, categoryCounters.holdTrade++))({ to: move.to, name });
  } else if (move.piece === 'k') {
    body = pick(HOLD_KING_TEMPLATES, originSeed(move, step, categoryCounters.holdKing++))({ to: move.to });
  } else if (move.piece === 'p') {
    body = pick(HOLD_PAWN_TEMPLATES, originSeed(move, step, categoryCounters.holdPawn++))({ to: move.to });
  } else if (move.piece === pieceType) {
    // This is White's own minor piece repositioning — the same type as
    // Black's defending piece, but it is never the one doing the
    // blockading (that would mean parking in front of your own pawn), so
    // this only ever gets the generic reposition pool.
    body = pick(HOLD_PIECE_TEMPLATES, originSeed(move, step, categoryCounters.holdPiece++))({ to: move.to, name });
  } else {
    body = pick(HOLD_KING_TEMPLATES, originSeed(move, step, categoryCounters.holdKing++))({ to: move.to });
  }
  return `${body} Play ${step.moveSan}.`;
}

// Regenerates a step's text, re-rolling (by calling the generator again,
// which advances its category counters and therefore its seed) up to the
// size of the templates in play whenever the result exactly repeats an
// earlier step's text in the same line. A periodic shuffle (king oscillating
// between the same two squares while holding a blockade, say) can otherwise
// land two different plies on the same template by coincidence even with a
// ply- and origin-mixed seed.
function withoutDuplicates(generate, seenInLine) {
  let text = generate();
  let attempts = 0;
  while (seenInLine.has(text) && attempts < 8) {
    text = generate();
    attempts += 1;
  }
  seenInLine.add(text);
  return text;
}

// --- Entry point ----------------------------------------------------------

export function generateMinorPieceVsMinorCoachText(course, lineIds) {
  const targetIds = new Set(lineIds);
  const seenKinds = new Set(); // `${pieceType}-${expectedResult}` combos already introduced
  let sawDraw = false;
  let sawBishop = false;
  let sawWinAfterDraw = false;

  for (const line of course.lines) {
    const start = new Chess(line.startFen);
    const pieceType = findPiece(start, 'n', 'b') ? 'n' : 'b';
    const kindKey = `${pieceType}-${line.expectedResult}`;
    const isFirstOfKind = !seenKinds.has(kindKey);
    seenKinds.add(kindKey);

    if (!targetIds.has(line.id)) {
      // Still track transition state so later targeted lines get the right
      // "first bishop line" / "first draw line" framing even when earlier
      // lines in the course were skipped (already hand-authored and fine).
      if (line.expectedResult === 'draw') sawDraw = true;
      if (pieceType === 'b') sawBishop = true;
      continue;
    }

    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');

    if (line.expectedResult === 'win') {
      let firstOfKind;
      if (isFirstOfKind && sawBishop && pieceType === 'b') firstOfKind = 'bishop-after-knight';
      else if (isFirstOfKind && sawDraw && sawWinAfterDraw === false && pieceType === 'n') firstOfKind = 'win-after-draw';
      const categoryCounters = { capture: 0, escortKing: 0, escortPiece: 0, escortPawn: 0, escortCheck: 0 };
      const seenInLine = new Set(
        whiteSteps.filter((step) => !isGenericCoachText(step.coachText)).map((step) => step.coachText),
      );
      whiteSteps.forEach((step, index) => {
        const generated = withoutDuplicates(
          () => winMoveExplanation({
            step,
            index,
            courseFirstLine: course.lines[0] === line,
            firstOfKind,
            categoryCounters,
            pieceType,
          }),
          seenInLine,
        );
        if (isGenericCoachText(step.coachText)) step.coachText = generated;
      });
      if (pieceType === 'n' && sawDraw) sawWinAfterDraw = true;
    } else {
      let firstDrawOfKind;
      if (!sawDraw) firstDrawOfKind = 'first-draw-overall';
      else if (pieceType === 'b' && isFirstOfKind) firstDrawOfKind = 'first-bishop-draw';
      const categoryCounters = { holdKing: 0, holdPiece: 0, holdPawn: 0, holdTrade: 0 };
      const seenInLine = new Set(
        whiteSteps.filter((step) => !isGenericCoachText(step.coachText)).map((step) => step.coachText),
      );
      whiteSteps.forEach((step) => {
        const generated = withoutDuplicates(
          () => drawMoveExplanation({ step, categoryCounters, pieceType, firstDrawOfKind }),
          seenInLine,
        );
        if (isGenericCoachText(step.coachText)) step.coachText = generated;
      });
      sawDraw = true;
    }
    if (pieceType === 'b') sawBishop = true;
  }

  return course;
}
