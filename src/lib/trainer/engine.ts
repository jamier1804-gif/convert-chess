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
  let cg: Api | null = null;
  let mounted = false;

  let userColor: 'white' | 'black' = 'white';
  let autoArrows: Arrow[] = [];
  let autoSquares: Square[] = [];
  // Off by default (zero behavior change for existing callers, who all
  // play one fixed color against an engine/opponent). When on, both
  // sides are draggable and dests always reflect whoever chess.js says
  // is actually to move — a free-form analysis sandbox instead of a
  // single-color game, for post-round position exploration.
  let analysisMode = false;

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

    const squareShapes = autoSquares.map((s) => ({
      orig: s.square as Key,
      brush: brushMap[s.brush ?? 'g'] ?? 'green'
    }));

    return [...arrowShapes, ...squareShapes, ...moveAnnotationShapes];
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
    cg = Chessground(el, {
      orientation: userColor,
      animation: { enabled: true, duration: 200 },
      draggable: {
        showGhost: true,
        distance: 2,
        autoDistance: true
      },
      selectable: { enabled: true },
      highlight: { lastMove: true, check: true },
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
        enabled: true,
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
          green:  { key: 'g', color: '#15781B', opacity: 1,   lineWidth: 10 },
          red:    { key: 'r', color: '#cc2222', opacity: 0.8, lineWidth: 10 },
          blue:   { key: 'b', color: '#3b82f6', opacity: 0.8, lineWidth: 10 },
          yellow: { key: 'y', color: '#f97316', opacity: 0.85, lineWidth: 10 },
          // Move-quality square tints (setMoveAnnotation) — solid-looking
          // full-square fill like chess.com's move review, on both the
          // origin and destination square of the graded move.
          annBlunder:    { key: 'ab', color: '#cc2222', opacity: 0.75, lineWidth: 10 },
          annMistake:    { key: 'am', color: '#e2882e', opacity: 0.7,  lineWidth: 10 },
          annInaccuracy: { key: 'ai', color: '#c9a52a', opacity: 0.65, lineWidth: 10 },
          annGood:       { key: 'ag', color: '#3f9142', opacity: 0.6,  lineWidth: 10 },
          annBest:       { key: 'ax', color: '#2fae4e', opacity: 0.65, lineWidth: 10 },
        }
      }
    });

    mounted = true;
  }

  function isMounted() {
    return mounted && !!cg;
  }

  function destroy() {
    cg = null;
    mounted = false;
  }

  function loadFen(fen: string) {
  game.load(fen);
  if (cg) cg.set({ lastMove: [] });
  // Don't call syncBoard here - caller is responsible
}

  function setOrientation(color: 'white' | 'black') {
    userColor = color;
    if (cg) {
      cg.set({
        orientation: color,
        movable: { color: analysisMode ? 'both' : color }
      });
    }
  }

  // See analysisMode's declaration. Only affects which side(s) can be
  // dragged (syncBoard/enableUserMoves) — orientation (which side sits at
  // the bottom) is untouched, so turning this on mid-game doesn't spin
  // the board around.
  function setAnalysisMode(enabled: boolean) {
    analysisMode = enabled;
  }

  function setAutoArrows(arrows: Arrow[] | undefined) {
    autoArrows = arrows ?? [];
    if (cg) cg.set({ drawable: { autoShapes: toAutoShapes() } });
  }

  function setAutoSquares(squares: Square[] | undefined) {
    autoSquares = squares ?? [];
    if (cg) cg.set({ drawable: { autoShapes: toAutoShapes() } });
  }

  function setAutoArrowsAndSquares(arrows: Arrow[] | undefined, squares: Square[] | undefined) {
    autoArrows = arrows ?? [];
    autoSquares = squares ?? [];
    if (cg) cg.set({ drawable: { autoShapes: toAutoShapes() } });
  }

  // Chess.com-style move-quality marking: both the origin and destination
  // squares get a full, solid tint (brush shapes — same layer as pieces, so
  // the piece itself still shows clearly on top), plus a small corner glyph
  // on the destination square only (customSvg — chessground renders that
  // layer above pieces).
  let moveAnnotationShapes: any[] = [];
  const QUALITY_STYLE: Record<string, { brush: string; badge: string; glyph: string }> = {
    blunder:     { brush: 'annBlunder',    badge: '#cc2222', glyph: '??' },
    mistake:     { brush: 'annMistake',    badge: '#e2882e', glyph: '?' },
    inaccuracy:  { brush: 'annInaccuracy', badge: '#c9a52a', glyph: '?!' },
    good:        { brush: 'annGood',       badge: '#3f9142', glyph: '✓' },
    best:        { brush: 'annBest',       badge: '#e0a600', glyph: '★' },
  };

  function setMoveAnnotation(origin: string | null, dest: string | null, quality: string | null) {
    const style = origin && dest && quality ? QUALITY_STYLE[quality] : null;
    if (!style) {
      moveAnnotationShapes = [];
    } else {
      const fontSize = style.glyph.length > 1 ? 14 : 19;
      moveAnnotationShapes = [
        { orig: origin as Key, brush: style.brush },
        { orig: dest as Key, brush: style.brush },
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
    if (cg) cg.set({ drawable: { autoShapes: toAutoShapes() } });
  }

  function syncBoard(lastMove?: [Key, Key]) {
    if (!cg) return;
    cg.set({
      fen: game.fen(),
      turnColor: game.turn() === 'w' ? 'white' : 'black',
      check: game.inCheck() ? (game.turn() === 'w' ? 'white' : 'black') : false,
      movable: {
        color: analysisMode ? 'both' : userColor,
        dests: analysisMode || game.turn() === userColor[0] ? toCgDests() : new Map(),
        showDests: true
      },
      drawable: { autoShapes: toAutoShapes() },
      ...(lastMove ? { lastMove } : {})
    });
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

  function clearShapes() {
    if (!cg) return;
    cg.set({ drawable: { shapes: [] } });
  }

  function drawArrow(from: string, to: string) {
    if (!cg) return;
    cg.set({
      drawable: {
        shapes: [{ orig: from as Key, dest: to as Key, brush: 'green' }]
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

  function revertToCurrent() {
    syncBoard();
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
    setAnalysisMode,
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
    clearShapes,
    drawArrow,
    resolveStepMove,
    playStep,
    tryUserMove,
    undoToUserTurn,
    revertToCurrent,
    turn,
    getFen,
    setDests,
    isCheckmate,
    isStalemate,
    isDraw,
    legalMoves
  };
}