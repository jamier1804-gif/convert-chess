import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key, Piece } from 'chessground/types';
import type { Step, Arrow, Square } from '$lib/types';

type Move = { from: string; to: string; promotion?: string };

const normalizeSan = (san: string) => (san || '').replace(/[+#]$/g, '');

const parseUci = (uci?: string) => {
  if (!uci || uci.length < 4) return null;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length >= 5 ? uci[4].toLowerCase() : undefined;
  return { from, to, promotion };
};

export function createTrainerEngine() {
  const game = new Chess();
  // Until a mode loads its position, the board is drawn empty. Chess.js and
  // Chessground both default to the starting position, which flashed all 32
  // pieces while a drill was loading.
  let positionLoaded = false;
  const EMPTY_FEN = '8/8/8/8/8/8/8/8';
  const boardFen = () => (positionLoaded ? game.fen() : EMPTY_FEN);
  let cg: Api | null = null;
  let mounted = false;
  let unbindBoundsRefresh: (() => void) | null = null;

  let userColor: 'white' | 'black' = 'white';
  let autoArrows: Arrow[] = [];
  let autoSquares: Square[] = [];
  // Off by default (zero behavior change for existing callers, who all
  // play one fixed color against an engine/opponent). When on, both
  // sides are draggable and dests always reflect whoever chess.js says
  // is actually to move — a free-form analysis sandbox instead of a
  // single-color game, for post-round position exploration.
  let analysisMode = false;
  let premoveEnabled = true;
  // The page's move handler, kept so a queued premove can be played through
  // the same path as a live move once the board takes moves again.
  let userMoveHandler: ((orig: string, dest: string) => void) | undefined;
  let queuedMoveTimer: ReturnType<typeof setTimeout> | null = null;

  const brushMap: Record<string, string> = {
    g: 'green',
    r: 'red',
    b: 'blue',
    y: 'yellow'
  };

  function toAutoShapes() {
    const arrowShapes = autoArrows.map((a) => {
      const shape: any = {
        orig: a.orig as Key,
        brush: brushMap[a.brush ?? 'g'] ?? 'green'
      };
      if (a.dest) shape.dest = a.dest as Key;
      return shape;
    });

    const squareShapes = autoSquares.filter((s) => !s.fill).map((s) => ({
      orig: s.square as Key,
      brush: brushMap[s.brush ?? 'g'] ?? 'green'
    }));

    return [...arrowShapes, ...squareShapes, ...moveAnnotationShapes];
  }

  function toHighlightMap() {
    const highlights = new Map<Key, string>(moveAnnotationHighlights);
    for (const square of autoSquares) {
      if (square.fill) highlights.set(square.square as Key, `concept-${square.brush}`);
    }
    return highlights;
  }

  function refreshTeachingShapes() {
    if (!cg) return;
    cg.set({
      highlight: { custom: toHighlightMap() },
      drawable: { autoShapes: toAutoShapes() },
    });
  }

  function toCgDests() {
    const dests = new Map<Key, Key[]>();
    for (const m of game.moves({ verbose: true })) {
      const from = m.from as Key;
      const to = m.to as Key;
      if (!dests.has(from)) dests.set(from, []);
      dests.get(from)!.push(to);
    }
    return dests;
  }

  function setDests(dests: Map<Key, Key[]>) {
    if (!cg) return;
    cg.set({
      movable: {
        color: userColor,
        dests
      }
    });
  }

  function getFen(): string {
    return game.fen();
  }

  function mount(
    el: HTMLElement,
    onUserMove?: (orig: string, dest: string) => void,
    onSelect?: (square: string) => void,
  ) {
    unbindBoundsRefresh?.();
    userMoveHandler = onUserMove;
    cg = Chessground(el, {
      fen: boardFen(),
      orientation: userColor,
      animation: { enabled: true, duration: 240 },
      draggable: {
        showGhost: true,
        distance: 2,
        autoDistance: true
      },
      selectable: { enabled: true },
      highlight: { lastMove: true, check: true, custom: toHighlightMap() },
      // Square-click handler (used by click-to-answer modes like Threat
      // Detection). Fires for any clicked square regardless of movability.
      // NB: must be an object, never undefined — passing `events: undefined`
      // overwrites Chessground's default {} and crashes redrawAll on state.events.insert.
      events: onSelect ? { select: (key) => onSelect(key as string) } : {},
      movable: {
        free: false,
        color: userColor,
        showDests: true,
        events: {
          after: (orig, dest) => onUserMove?.(orig, dest)
        }
      },
      premovable: {
        enabled: premoveEnabled,
        showDests: true,
        events: {
          // Chessground's default premove UX (à la lichess) only
          // highlights the two squares and leaves the piece on its origin
          // square. Chess.com-style shows the piece already sitting on the
          // target square instead — purely visual, the real chess.js game
          // state is untouched until the premove actually plays. Deferred
          // one tick so we're not mutating chessground state re-entrantly
          // from inside its own drag-end handling.
          set: (orig, dest) => {
            const piece: Piece | undefined = cg?.state.pieces.get(orig);
            if (!piece) return;
            setTimeout(() => {
              cg?.setPieces(new Map([[orig, undefined], [dest, piece]]));
            }, 0);
          },
          unset: () => {
            setTimeout(() => {
              cg?.set({ fen: game.fen() });
            }, 0);
          }
        }
      },
      drawable: {
        enabled: true,
        visible: true,
        autoShapes: toAutoShapes(),
        brushes: {
          green:  { key: 'g', color: '#2f8f4e', opacity: 0.82, lineWidth: 7 },
          red:    { key: 'r', color: '#d64b4b', opacity: 0.74, lineWidth: 7 },
          blue:   { key: 'b', color: '#4f83d8', opacity: 0.72, lineWidth: 7 },
          yellow: { key: 'y', color: '#d9a928', opacity: 0.76, lineWidth: 7 },
        }
      }
    });

    unbindBoundsRefresh = bindBoundsRefresh(el);
    mounted = true;
  }

  // Chessground caches the board's viewport rect and only clears it on
  // window scroll/resize. When a panel above the board changes height
  // (mobile layouts stack the HUD over the board), the board moves without
  // resizing and taps land a rank off. Clearing the cache on capture-phase
  // pointerdown runs before Chessground's own mousedown/touchstart handlers
  // read it, so every mode gets fresh bounds for every tap and drag.
  function bindBoundsRefresh(el: HTMLElement): () => void {
    const onPointerDown = () => refreshBounds();
    el.addEventListener('pointerdown', onPointerDown, { capture: true });
    // A board that resizes (rotation, sidebar collapse) also changes rect.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => refreshBounds()) : null;
    observer?.observe(el);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown, { capture: true });
      observer?.disconnect();
    };
  }

  function isMounted() {
    return mounted && !!cg;
  }

  function destroy() {
    unbindBoundsRefresh?.();
    unbindBoundsRefresh = null;
    if (queuedMoveTimer) clearTimeout(queuedMoveTimer);
    queuedMoveTimer = null;
    userMoveHandler = undefined;
    cg = null;
    mounted = false;
  }

  function loadFen(fen: string) {
  game.load(fen);
  positionLoaded = true;
  shownLastMove = undefined;
  // A premove belongs to the position it was made in, never the next one.
  cg?.cancelPremove();
  if (cg) cg.set({ lastMove: [] });
  // Don't call syncBoard here - caller is responsible
}

  function setOrientation(color: 'white' | 'black') {
    userColor = color;
    if (cg) {
      const flipped = cg.state.orientation !== color;
      cg.set({
        orientation: color,
        movable: { color: analysisMode ? 'both' : color }
      });
      // Flipping rebuilds chessground's DOM, but a redraw queued before the
      // flip still fires afterwards, draws the arrows into the discarded SVG
      // and records them as drawn, so the live board never shows them. Redraw
      // once more after that stale frame.
      if (flipped) requestAnimationFrame(() => cg?.redrawAll());
    }
  }

  /** Flip only the visual board. The learner's movable colour stays unchanged. */
  function flipBoard() {
    if (!cg) return;
    cg.set({ orientation: cg.state.orientation === 'white' ? 'black' : 'white' });
    requestAnimationFrame(() => cg?.redrawAll());
  }

  // See analysisMode's declaration. Only affects which side(s) can be
  // dragged (syncBoard/enableUserMoves) — orientation (which side sits at
  // the bottom) is untouched, so turning this on mid-game doesn't spin
  // the board around.
  function setAnalysisMode(enabled: boolean) {
    analysisMode = enabled;
  }

  // Premoves are on by default: one made during a reply is held and played
  // once the board takes moves again (see scheduleQueuedMove).
  function setPremoveEnabled(enabled: boolean) {
    premoveEnabled = enabled;
    if (!enabled) cg?.cancelPremove();
    cg?.set({ premovable: { enabled } });
  }

  function setAutoArrows(arrows: Arrow[] | undefined) {
    autoArrows = arrows ?? [];
    refreshTeachingShapes();
  }

  function setAutoSquares(squares: Square[] | undefined) {
    autoSquares = squares ?? [];
    refreshTeachingShapes();
  }

  function setAutoArrowsAndSquares(arrows: Arrow[] | undefined, squares: Square[] | undefined) {
    autoArrows = arrows ?? [];
    autoSquares = squares ?? [];
    refreshTeachingShapes();
  }

  // Chess.com-style move-quality marking: `highlight.custom` creates real
  // full-square overlays beneath the pieces. A drawable shape without a
  // destination is a ring in chessground, which was why the old version
  // showed circles instead of filling the squares. The small corner glyph
  // stays in the custom SVG layer above the pieces.
  let moveAnnotationShapes: any[] = [];
  let moveAnnotationHighlights = new Map<Key, string>();
  const QUALITY_STYLE: Record<string, { badge: string; glyph: string }> = {
    blunder:     { badge: '#cc2222', glyph: '??' },
    mistake:     { badge: '#e2882e', glyph: '?' },
    inaccuracy:  { badge: '#c9a52a', glyph: '?!' },
    good:        { badge: '#3f9142', glyph: '✓' },
    best:        { badge: '#e0a600', glyph: '★' },
  };

  function setMoveAnnotation(origin: string | null, dest: string | null, quality: string | null) {
    const style = origin && dest && quality ? QUALITY_STYLE[quality] : null;
    if (!style) {
      moveAnnotationShapes = [];
      moveAnnotationHighlights = new Map();
    } else {
      const fontSize = style.glyph.length > 1 ? 14 : 19;
      const squareClass = `annotation-${quality}`;
      moveAnnotationHighlights = new Map([
        [origin as Key, squareClass],
        [dest as Key, squareClass],
      ]);
      moveAnnotationShapes = [
        {
          orig: dest as Key,
          customSvg: {
            center: 'orig',
            html: `<circle cx="80" cy="20" r="17" fill="${style.badge}" stroke="#0a0a09" stroke-width="2.5"/>` +
              `<text x="80" y="26" font-size="${fontSize}" font-weight="800" text-anchor="middle" fill="#fff">${style.glyph}</text>`,
          },
        },
      ];
    }
    if (cg) cg.set({
      highlight: { custom: toHighlightMap() },
      drawable: { autoShapes: toAutoShapes() },
    });
  }

  // The last move the board was told to highlight, so a rejected move's
  // highlight can be put back to it.
  let shownLastMove: [Key, Key] | undefined;

  function syncBoard(lastMove?: [Key, Key]) {
    if (!cg) return;
    if (lastMove) shownLastMove = lastMove;
    cg.set({
      fen: boardFen(),
      turnColor: game.turn() === 'w' ? 'white' : 'black',
      check: game.inCheck() ? (game.turn() === 'w' ? 'white' : 'black') : false,
      movable: {
        color: analysisMode ? 'both' : userColor,
        dests: analysisMode || game.turn() === userColor[0] ? toCgDests() : new Map(),
        showDests: true
      },
      drawable: { autoShapes: toAutoShapes() },
      highlight: { custom: toHighlightMap() },
      ...(lastMove ? { lastMove } : {})
    });
    // iOS Safari can fail to repaint a piece after a long slide (the move's
    // squares light up but the piece is blank). Rebuilding the piece layer
    // once the 200ms animation has finished forces it to paint.
    if (lastMove) {
      setTimeout(() => {
        if (cg && !cg.state.draggable.current) cg.redrawAll();
      }, 260);
    }
    // Setting the FEN wipes the queued premove's piece off its target square.
    showQueuedMove();
    if (game.turn() === userColor[0]) scheduleQueuedMove();
  }

  function setTurn(color: 'white' | 'black') {
    if (!cg) return;
    cg.set({ turnColor: color });
  }

  function enableUserMoves() {
    if (!cg) return;
    cg.set({
      movable: {
        color: analysisMode ? 'both' : userColor,
        dests: toCgDests(),
        showDests: true
      }
    });
    scheduleQueuedMove();
  }

  function disableUserMoves() {
    if (!cg) return;
    cg.set({ movable: { dests: new Map() } });
  }

  function lockBoard() {
    disableUserMoves();
  }

  // Reads back whatever premove the player has queued, if any. Chessground
  // itself never validates/plays this for us — its own playPremove() reads
  // state.pieces to check the move, but our set-time visual overlay
  // (below) has already moved the on-screen piece to `dest`, so as far as
  // chessground's own bookkeeping is concerned there's no piece left at
  // `orig` and playPremove() would silently no-op. The caller is expected
  // to validate legality against the real game state and, if legal, play
  // it through the normal move path (same as a live user move).
  function getQueuedPremove(): { orig: string; dest: string } | null {
    const current = cg?.state.premovable.current;
    if (!current) return null;
    return { orig: current[0], dest: current[1] };
  }

  // Clears any queued premove without playing it — used at round
  // boundaries (so a premove can't leak into the next round's starting
  // position) and after a stale/illegal premove is discovered.
  function cancelPremove() {
    cg?.cancelPremove();
  }

  // Show a queued premove's piece on its target square, chess.com-style.
  function showQueuedMove() {
    const current = cg?.state.premovable.current;
    if (!cg || !current) return;
    const piece = cg.state.pieces.get(current[0]);
    // The reply may have captured the queued piece; never slide the opponent's.
    if (piece?.color === userColor) cg.setPieces(new Map([[current[0], undefined], [current[1], piece]]));
  }

  // A move the page couldn't take yet (its reply was still playing, though
  // the board already let a drag through). Put the board back to the real
  // position and keep the move queued as a premove instead of dropping it.
  function holdMove(orig: string, dest: string) {
    if (!cg) return;
    // The drag already flipped the board's turn to the opponent; put it back
    // too, or every later drag is taken as a premove and nothing plays.
    cg.set({
      fen: boardFen(),
      turnColor: game.turn() === 'w' ? 'white' : 'black',
      selected: undefined,
      lastMove: shownLastMove,
    });
    if (!premoveEnabled || orig === dest) return;
    cg.state.premovable.current = [orig as Key, dest as Key];
    showQueuedMove();
    cg.state.dom.redraw();
  }

  // Play the queued premove once the board is open for the player's move.
  // Deferred so the page finishes switching to its "your move" state first.
  // A move the page still can't take comes back through holdMove, which
  // doesn't reschedule, so this never spins.
  function scheduleQueuedMove() {
    if (queuedMoveTimer || !cg?.state.premovable.current) return;
    queuedMoveTimer = setTimeout(() => {
      queuedMoveTimer = null;
      const queued = getQueuedPremove();
      if (!cg || !queued || !userMoveHandler) return;
      if (!analysisMode && game.turn() !== userColor[0]) return;
      const dests = cg.state.movable.dests;
      if (!dests || dests.size === 0) return; // not taking moves yet: keep it queued
      cg.cancelPremove();
      if (!dests.get(queued.orig as Key)?.includes(queued.dest as Key)) {
        syncBoard();
        return;
      }
      userMoveHandler(queued.orig, queued.dest);
    }, 0);
  }

  function clearShapes() {
    if (!cg) return;
    cg.set({ drawable: { shapes: [] } });
  }

  function drawArrow(from: string, to: string, brush: 'green' | 'red' = 'green') {
    if (!cg) return;
    cg.set({
      drawable: {
        shapes: [{ orig: from as Key, dest: to as Key, brush }]
      }
    });
  }

  function circleSquare(square: string) {
    if (!cg) return;
    cg.set({
      drawable: {
        shapes: [{ orig: square as Key, brush: 'green' }]
      }
    });
  }

  function turn() {
    return game.turn() === 'w' ? 'white' : 'black';
  }

  function isCheckmate() {
    return game.isCheckmate();
  }

  function isStalemate() {
    return game.isStalemate();
  }

  function isDraw() {
    return game.isDraw();
  }

  function isGameOver() {
    return game.isGameOver();
  }

  // Ends only on positions the board itself ends: checkmate, stalemate or
  // insufficient material. A threefold repetition or the fifty-move rule is
  // a draw a player may claim, so scripted lessons can play through it.
  function isBoardTerminal() {
    return game.isCheckmate() || game.isStalemate() || game.isInsufficientMaterial();
  }

  function legalMoves(): { from: string; to: string }[] {
    return game.moves({ verbose: true }).map((m) => ({ from: m.from, to: m.to }));
  }

  function resolveStepMove(step: Step): Move | null {
    if (step.uci) {
      const parsed = parseUci(step.uci);
      if (parsed) return parsed;
    }

    if (!step.move) return null;

    const target = normalizeSan(step.move);
    const candidates = game
      .moves({ verbose: true })
      .filter((m) => normalizeSan(m.san) === target);

    if (candidates.length === 1) {
      const m = candidates[0];
      return { from: m.from, to: m.to, promotion: m.promotion || undefined };
    }

    return null;
  }

  function playStep(step: Step): { ok: boolean; capture: boolean } {
    const resolved = resolveStepMove(step);
    if (!resolved) return { ok: false, capture: false };

    try {
      const moveResult = game.move({
        from: resolved.from,
        to: resolved.to,
        promotion: resolved.promotion || 'q'
      });

      if (!moveResult) return { ok: false, capture: false };

      syncBoard([resolved.from as Key, resolved.to as Key]);
      return { ok: true, capture: !!moveResult.captured };
    } catch (e) {
      return { ok: false, capture: false };
    }
  }

  function tryUserMove(orig: string, dest: string, expectedStep: Step): { ok: boolean; capture: boolean } {
    const resolved = resolveStepMove(expectedStep);
    const isCorrectCoords = resolved && orig === resolved.from && dest === resolved.to;

    if (!isCorrectCoords) {
      setTimeout(() => syncBoard(), 50);
      return { ok: false, capture: false };
    }

    try {
      const moveResult = game.move({ from: orig, to: dest, promotion: 'q' });

      if (!moveResult) {
        setTimeout(() => syncBoard(), 50);
        return { ok: false, capture: false };
      }

      autoArrows = [];
      autoSquares = [];
      // For promotions, syncBoard immediately so the queen appears — chessground
      // only shows the pawn moving and doesn't know to change the piece type.
      if (moveResult.promotion) {
        syncBoard([orig as Key, dest as Key]);
      }
      // Otherwise don't syncBoard here — chessground already shows the move visually,
      // and the caller (playOpponent → playStep) will syncBoard after the opponent replies.
      return { ok: true, capture: !!moveResult.captured };
    } catch (e) {
      setTimeout(() => syncBoard(), 50);
      return { ok: false, capture: false };
    }
  }

  function undoToUserTurn(): number | null {
    if (game.history().length === 0) return null;
    game.undo();
    syncBoard();
    return 1;
  }

  // Undo a move the player dragged that the trainer rejected, including the
  // highlight Chessground put on its squares.
  function revertToCurrent() {
    syncBoard();
    cg?.set({ lastMove: shownLastMove, selected: undefined });
  }

  // Chessground memoizes the board's viewport bounds for pointer math. A
  // responsive CSS reflow can move the board without resizing it, leaving
  // that cache stale until the next scroll/resize event.
  function refreshBounds() {
    cg?.state.dom.bounds.clear();
  }

  // Apply a move to the internal game state without touching Chessground visually.
  // Used when the user has already moved on the board (cg updated) but game hasn't.
  function applyMoveToGame(from: string, to: string, promotion = 'q'): boolean {
    try {
      return !!game.move({ from, to, promotion });
    } catch { return false; }
  }

  return {
    mount,
    isMounted,
    destroy,
    loadFen,
    applyMoveToGame,
    setOrientation,
    flipBoard,
    setAnalysisMode,
    setPremoveEnabled,
    setAutoArrows,
    setAutoSquares,
    setAutoArrowsAndSquares,
    setMoveAnnotation,
    syncBoard,
    setTurn,
    enableUserMoves,
    disableUserMoves,
    lockBoard,
    getQueuedPremove,
    cancelPremove,
    holdMove,
    clearShapes,
    drawArrow,
    circleSquare,
    resolveStepMove,
    playStep,
    tryUserMove,
    undoToUserTurn,
    revertToCurrent,
    refreshBounds,
    turn,
    getFen,
    setDests,
    isCheckmate,
    isStalemate,
    isDraw,
    isGameOver,
    isBoardTerminal,
    legalMoves
  };
}
