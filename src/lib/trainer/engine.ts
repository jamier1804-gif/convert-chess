import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';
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

    return [...arrowShapes, ...squareShapes];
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
      drawable: {
        enabled: true,
        visible: true,
        autoShapes: toAutoShapes(),
        brushes: {
          green:  { key: 'g', color: '#15781B', opacity: 1,   lineWidth: 10 },
          red:    { key: 'r', color: '#cc2222', opacity: 0.8, lineWidth: 10 },
          blue:   { key: 'b', color: '#3b82f6', opacity: 0.8, lineWidth: 10 },
          yellow: { key: 'y', color: '#f97316', opacity: 0.85, lineWidth: 10 }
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
        movable: { color: color }
      });
    }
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

  function syncBoard(lastMove?: [Key, Key]) {
    if (!cg) return;
    cg.set({
      fen: game.fen(),
      turnColor: game.turn() === 'w' ? 'white' : 'black',
      check: game.inCheck() ? (game.turn() === 'w' ? 'white' : 'black') : false,
      movable: {
        color: userColor,
        dests: game.turn() === userColor[0] ? toCgDests() : new Map(),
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
        color: userColor,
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
    setAutoArrows,
    setAutoSquares,
    setAutoArrowsAndSquares,
    syncBoard,
    setTurn,
    enableUserMoves,
    disableUserMoves,
    lockBoard,
    clearShapes,
    drawArrow,
    resolveStepMove,
    playStep,
    tryUserMove,
    undoToUserTurn,
    revertToCurrent,
    turn,
    getFen,
    setDests
  };
}