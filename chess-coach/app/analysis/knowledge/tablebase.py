"""Optional Syzygy tablebase evidence — exact truth for small endgames.

Local files only (``COACH_TABLEBASE_PATH``); no network calls. Every failure
mode degrades to ``{"available": False, "reason": ...}`` so analysis never
breaks because tablebases are absent, partial, or corrupt.
"""

from __future__ import annotations

import logging
from typing import Any, Optional

import chess

from ...config import get_settings

logger = logging.getLogger("knowledge")

MAX_TABLEBASE_PIECES = 7

_SUMMARIES = {
    "draw": "This position is theoretically drawn with best play.",
    "win": "This position is theoretically winning for the side to move with best play.",
    "loss": "This position is theoretically lost for the side to move with best play.",
}


def _result(wdl: int) -> str:
    return "win" if wdl > 0 else "loss" if wdl < 0 else "draw"


class TablebaseProvider:
    """Probes local Syzygy files; injectable ``tablebase`` object for tests."""

    def __init__(self, path: Optional[str] = None, tablebase: Any = None) -> None:
        self.path = get_settings().tablebase_path if path is None else path
        self._tablebase = tablebase
        self._injected = tablebase is not None
        self._open_attempted = tablebase is not None

    # -- lifecycle -------------------------------------------------------- #

    def _open(self) -> Any:
        if not self._open_attempted:
            self._open_attempted = True
            try:
                import chess.syzygy

                self._tablebase = chess.syzygy.open_tablebase(self.path)
            except Exception:
                logger.warning("could not open tablebase directory %r", self.path)
                self._tablebase = None
        return self._tablebase

    def status(self) -> str:
        if not self.path and not self._injected:
            return "not_configured"
        return "available" if self._open() is not None else "unavailable"

    # -- probing ---------------------------------------------------------- #

    def probe(self, fen: str) -> dict[str, Any]:
        """Exact WDL/DTZ evidence for ``fen``, or a safe unavailable report."""
        try:
            board = chess.Board(fen)
        except ValueError:
            return {"available": False, "reason": "error"}
        piece_count = len(board.piece_map())
        if not self.path and not self._injected:
            return {"available": False, "reason": "not_configured", "piece_count": piece_count}
        if piece_count > MAX_TABLEBASE_PIECES:
            return {"available": False, "reason": "too_many_pieces", "piece_count": piece_count}
        tablebase = self._open()
        if tablebase is None:
            return {"available": False, "reason": "missing_files", "piece_count": piece_count}
        try:
            wdl = tablebase.probe_wdl(board)
            dtz = tablebase.probe_dtz(board)
        except KeyError:
            return {"available": False, "reason": "missing_files", "piece_count": piece_count}
        except Exception:
            logger.exception("tablebase probe failed")
            return {"available": False, "reason": "error", "piece_count": piece_count}
        result = _result(wdl)
        return {
            "available": True,
            "piece_count": piece_count,
            "result": result,
            "wdl": int(wdl),
            "dtz": int(dtz),
            "side_to_move": "white" if board.turn == chess.WHITE else "black",
            "best_moves": self._best_moves(board, tablebase),
            "summary": _SUMMARIES[result],
            "confidence": 1.0,
        }

    def _best_moves(self, board: chess.Board, tablebase: Any) -> list[dict[str, Any]]:
        """Legal moves that preserve the best available outcome for the mover."""
        outcomes = []
        for move in board.legal_moves:
            san = board.san(move)
            child = board.copy(stack=False)
            child.push(move)
            try:
                if child.is_checkmate():
                    move_wdl, move_dtz = 2, 0
                elif child.is_stalemate() or child.is_insufficient_material():
                    move_wdl, move_dtz = 0, 0
                else:
                    move_wdl = -tablebase.probe_wdl(child)
                    move_dtz = -tablebase.probe_dtz(child)
            except Exception:
                continue
            outcomes.append({"move": move.uci(), "san": san, "wdl": move_wdl, "dtz": int(move_dtz)})
        if not outcomes:
            return []
        best_wdl = max(item["wdl"] for item in outcomes)
        best = [item for item in outcomes if item["wdl"] == best_wdl]
        best.sort(key=lambda item: abs(item["dtz"]))  # fastest conversion first
        return [
            {"move": item["move"], "san": item["san"], "result": _result(item["wdl"]), "dtz": item["dtz"]}
            for item in best[:6]
        ]

    def move_result(self, fen: str, uci: str) -> Optional[dict[str, Any]]:
        """Exact outcome (mover's perspective) of one candidate move, or None."""
        try:
            board = chess.Board(fen)
            move = chess.Move.from_uci(uci)
            if move not in board.legal_moves:
                return None
            san = board.san(move)
            board.push(move)
            if board.is_checkmate():
                return {"move": uci, "san": san, "result": "win", "dtz": 0}
            if board.is_stalemate() or board.is_insufficient_material():
                return {"move": uci, "san": san, "result": "draw", "dtz": 0}
            tablebase = self._open()
            if tablebase is None or len(board.piece_map()) > MAX_TABLEBASE_PIECES:
                return None
            wdl = -tablebase.probe_wdl(board)
            dtz = -tablebase.probe_dtz(board)
            return {"move": uci, "san": san, "result": _result(wdl), "dtz": int(dtz)}
        except Exception:
            return None


def engine_agreement(probe: dict[str, Any], eval_cp: Optional[int], eval_mate: Optional[int]) -> Optional[str]:
    """Whether a mover-POV Stockfish score matches the exact tablebase result."""
    if not probe.get("available"):
        return None
    result = probe.get("result")
    if eval_mate is not None:
        return "agrees" if (result == "win") == (eval_mate > 0) else "approximate"
    if eval_cp is None:
        return None
    if result == "draw":
        return "agrees" if abs(eval_cp) < 100 else "approximate"
    if result == "win":
        return "agrees" if eval_cp > 50 else "approximate"
    return "agrees" if eval_cp < -50 else "approximate"
