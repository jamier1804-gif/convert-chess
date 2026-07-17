"""The coach agent's chess toolbox.

Each tool is a deterministic function over (board truth + engine output) that
the coaching LLM calls while investigating a position. The agent never asserts
chess facts from its own intuition — it researches with these tools and the
grounding gate later checks that every line it cites was actually visited.

Conventions
-----------
* All evaluations returned to the agent are from **White's point of view**
  (positive = White better), both as numbers and as words. This removes the
  side-to-move POV flipping that historically caused wrong-way claims.
* Every tool records the FENs it visited and the SAN moves it surfaced on the
  toolbox instance (``visited_fens`` / ``seen_sans``); the grounding gate uses
  those as the set of anchors the final answer may cite lines from.
* Tools never raise on bad agent input (illegal move, bad FEN) — they return a
  structured error so the agent can correct itself.
"""

from __future__ import annotations

import re
from typing import Optional

import chess

from .engine import EngineService
from .evidence import PIECE_NAME, PIECE_VALUE, _hanging_pieces, _material
from .mistakes import MistakeClassifier

_MAX_PV_PLIES = 10


def white_pov(cp: Optional[int], mate: Optional[int], turn: chess.Color) -> tuple[Optional[int], Optional[int]]:
    """Convert a side-to-move-relative (cp, mate) score to White's POV."""
    if turn == chess.WHITE:
        return cp, mate
    return (None if cp is None else -cp), (None if mate is None else -mate)


def eval_words(cp_white: Optional[int], mate_white: Optional[int]) -> str:
    """Human-readable White-POV evaluation."""
    if mate_white is not None:
        if mate_white > 0:
            return f"White has forced mate in {mate_white}"
        if mate_white < 0:
            return f"Black has forced mate in {abs(mate_white)}"
        return "checkmate is on the board"
    if cp_white is None:
        return "unclear"
    magnitude = abs(cp_white)
    if magnitude < 30:
        return "roughly equal"
    side = "White" if cp_white > 0 else "Black"
    if magnitude < 90:
        return f"{side} is slightly better"
    if magnitude < 250:
        return f"{side} is clearly better"
    if magnitude < 600:
        return f"{side} is winning"
    return f"{side} is completely winning"


def _eval_dict(cp_white: Optional[int], mate_white: Optional[int]) -> dict:
    return {"cp_white": cp_white, "mate_white": mate_white, "words": eval_words(cp_white, mate_white)}


class ChessToolbox:
    """One agent run's tool implementations + visited-position record."""

    def __init__(self, engine: EngineService, probe_depth: int = 14) -> None:
        self.engine = engine
        self.probe_depth = probe_depth
        self.visited_fens: list[str] = []
        self.seen_sans: set[str] = set()
        self.saw_mate_score = False

    # -- bookkeeping ------------------------------------------------------ #

    def add_anchor(self, fen: str) -> None:
        """Register a FEN the answer may cite lines from (dedup, order kept)."""
        if fen not in self.visited_fens:
            self.visited_fens.append(fen)

    def _note_sans(self, sans: list[str]) -> None:
        for san in sans:
            self.seen_sans.add(san.rstrip("+#"))

    def _note_eval(self, mate_white: Optional[int]) -> None:
        if mate_white is not None:
            self.saw_mate_score = True

    def _parse_fen(self, fen: str) -> chess.Board | dict:
        try:
            return chess.Board(fen)
        except ValueError as exc:
            return {"error": f"invalid FEN: {exc}"}

    def _parse_move(self, board: chess.Board, move: str) -> chess.Move | dict:
        # Models often write moves as "3...Nxe5" or "Qxe5!?" — strip the wrapper.
        move = re.sub(r"^\d{1,3}\.(?:\.\.)?\s*", "", move.strip()).rstrip("!?")
        try:
            return board.parse_san(move)
        except ValueError:
            pass
        try:
            mv = chess.Move.from_uci(move.lower())
            if mv in board.legal_moves:
                return mv
        except ValueError:
            pass
        return {
            "error": f"'{move}' is not a legal move in this position "
            f"(side to move: {'White' if board.turn else 'Black'})."
        }

    # -- tools ------------------------------------------------------------ #

    def engine_lines(self, fen: str, multipv: int = 4, depth: Optional[int] = None) -> dict:
        """Top engine lines for a position."""
        board = self._parse_fen(fen)
        if isinstance(board, dict):
            return board
        multipv = max(1, min(int(multipv or 4), 8))
        analysis = self.engine.analyse_fen(board.fen(), depth=depth or self.probe_depth, multipv=multipv)
        self.add_anchor(board.fen())

        lines = []
        for line in analysis.lines:
            cp_w, mate_w = white_pov(line.score_cp, line.mate, board.turn)
            self._note_eval(mate_w)
            pv = line.pv_san[:_MAX_PV_PLIES]
            self._note_sans(pv)
            lines.append(
                {
                    "rank": line.rank,
                    "move": line.san,
                    "eval": _eval_dict(cp_w, mate_w),
                    "line": pv,
                }
            )
        return {
            "fen": board.fen(),
            "side_to_move": "White" if board.turn else "Black",
            "in_check": board.is_check(),
            "lines": lines,
        }

    def evaluate_move(self, fen: str, move: str, depth: Optional[int] = None) -> dict:
        """Judge one candidate move: eval after it, loss vs best, best reply."""
        board = self._parse_fen(fen)
        if isinstance(board, dict):
            return board
        mv = self._parse_move(board, move)
        if isinstance(mv, dict):
            return mv

        depth = depth or self.probe_depth
        san = board.san(mv)
        self._note_sans([san])
        mover = board.turn
        self.add_anchor(board.fen())

        best = self.engine.analyse_fen(board.fen(), depth=depth, multipv=1)
        best_line = best.lines[0] if best.lines else None

        after = board.copy()
        after.push(mv)
        self.add_anchor(after.fen())

        if after.is_checkmate():
            self.saw_mate_score = True
            return {
                "move": san,
                "is_checkmate": True,
                "eval_after": {"words": f"checkmate — {san} ends the game"},
            }
        if after.is_game_over():
            return {"move": san, "eval_after": _eval_dict(0, None), "note": "The game is drawn after this move."}

        reply = self.engine.analyse_fen(after.fen(), depth=depth, multipv=1)
        reply_line = reply.lines[0] if reply.lines else None

        # Mover-POV loss vs the engine's best move, for an honest verdict.
        from .game_analysis import EvalScore, _unified  # local import avoids cycle

        loss = None
        verdict = None
        if best_line and reply_line:
            from types import SimpleNamespace

            before_u = _unified(best_line.score_cp, best_line.mate)
            after_u = -_unified(reply_line.score_cp, reply_line.mate)
            loss = max(0, before_u - after_u)
            # Mover-POV eval after the move is the negation of the reply eval.
            if reply_line.mate is not None:
                mover_after = EvalScore(cp=None, mate=-reply_line.mate)
            else:
                mover_after = EvalScore(cp=-(reply_line.score_cp or 0), mate=None)
            verdict = MistakeClassifier().classify(
                SimpleNamespace(
                    eval_before=EvalScore(cp=best_line.score_cp, mate=best_line.mate),
                    eval_after=mover_after,
                    eval_loss_cp=loss,
                )
            )

        result: dict = {"move": san, "is_engine_best": bool(best_line and best_line.san == san)}
        if reply_line:
            cp_w, mate_w = white_pov(reply_line.score_cp, reply_line.mate, after.turn)
            self._note_eval(mate_w)
            pv = reply_line.pv_san[:_MAX_PV_PLIES]
            self._note_sans(pv)
            result["eval_after"] = _eval_dict(cp_w, mate_w)
            result["best_reply"] = {"move": reply_line.san, "line": pv}
        if best_line:
            cp_w, mate_w = white_pov(best_line.score_cp, best_line.mate, mover)
            self._note_eval(mate_w)
            self._note_sans(best_line.pv_san[:_MAX_PV_PLIES])
            result["engine_best_instead"] = {
                "move": best_line.san,
                "eval": _eval_dict(cp_w, mate_w),
                "line": best_line.pv_san[:_MAX_PV_PLIES],
            }
        if loss is not None:
            result["loses_cp_vs_best"] = loss
            result["verdict"] = verdict
        return result

    def play_line(self, fen: str, moves: list[str], depth: Optional[int] = None) -> dict:
        """Replay a sequence of moves, annotating each ply; eval the end position.

        On an illegal ply the replay stops there and reports it — this is how the
        agent discovers a line it imagined is actually impossible.
        """
        board = self._parse_fen(fen)
        if isinstance(board, dict):
            return board
        self.add_anchor(board.fen())
        start_white, start_black = _material(board)

        plies: list[dict] = []
        for raw in list(moves)[:24]:
            mv = self._parse_move(board, str(raw))
            if isinstance(mv, dict):
                return {
                    "fen": fen,
                    "plies": plies,
                    "illegal_move": str(raw),
                    "error": f"After {' '.join(p['san'] for p in plies) or '(start)'}: {mv['error']}",
                }
            san = board.san(mv)
            note = {
                "san": san,
                "by": "White" if board.turn else "Black",
                "is_capture": board.is_capture(mv),
            }
            if board.is_capture(mv):
                captured = (
                    chess.PAWN if board.is_en_passant(mv)
                    else board.piece_at(mv.to_square).piece_type
                )
                note["captures"] = PIECE_NAME[captured]
            board.push(mv)
            self.add_anchor(board.fen())
            self._note_sans([san])
            if board.is_checkmate():
                note["is_checkmate"] = True
                self.saw_mate_score = True
            elif board.is_check():
                note["is_check"] = True
            plies.append(note)
            if board.is_game_over():
                break

        end_white, end_black = _material(board)
        result: dict = {
            "line": [p["san"] for p in plies],
            "plies": plies,
            "final_fen": board.fen(),
            "material_change": {
                "white": end_white - start_white,
                "black": end_black - start_black,
            },
        }
        if board.is_checkmate():
            result["final_eval"] = {"words": "checkmate"}
        elif board.is_game_over():
            result["final_eval"] = {"words": "game over (draw)"}
        else:
            analysis = self.engine.analyse_fen(board.fen(), depth=depth or self.probe_depth, multipv=1)
            if analysis.lines:
                top = analysis.lines[0]
                cp_w, mate_w = white_pov(top.score_cp, top.mate, board.turn)
                self._note_eval(mate_w)
                self._note_sans(top.pv_san[:_MAX_PV_PLIES])
                result["final_eval"] = _eval_dict(cp_w, mate_w)
                result["best_continuation"] = top.pv_san[:_MAX_PV_PLIES]
        return result

    def threats(self, fen: str) -> dict:
        """What the *opponent* of the side to move is threatening, plus loose pieces.

        Uses a null-move probe: if the side to move passed, what would the
        opponent play? That is the concrete threat the position contains.
        """
        board = self._parse_fen(fen)
        if isinstance(board, dict):
            return board
        self.add_anchor(board.fen())

        result: dict = {
            "side_to_move": "White" if board.turn else "Black",
            "hanging_white_pieces": _hanging_pieces(board, chess.WHITE),
            "hanging_black_pieces": _hanging_pieces(board, chess.BLACK),
        }
        if board.is_check():
            result["note"] = "The side to move is in check — resolve the check first."
            return result

        probe = board.copy()
        probe.push(chess.Move.null())
        analysis = self.engine.analyse_fen(probe.fen(), depth=max(8, self.probe_depth - 2), multipv=3)
        ideas = []
        for line in analysis.lines:
            cp_w, mate_w = white_pov(line.score_cp, line.mate, probe.turn)
            self._note_eval(mate_w)
            pv = line.pv_san[:6]
            self._note_sans(pv)
            ideas.append({"move": line.san, "eval_if_allowed": _eval_dict(cp_w, mate_w), "line": pv})
        result["if_side_to_move_passed_opponent_plays"] = ideas
        return result

    def board_geometry(self, fen: str) -> dict:
        """Static geometry: contested pieces (attackers vs defenders) and pins."""
        board = self._parse_fen(fen)
        if isinstance(board, dict):
            return board
        self.add_anchor(board.fen())

        contested: list[dict] = []
        for square, piece in board.piece_map().items():
            attackers = board.attackers(not piece.color, square)
            if not attackers and not board.is_pinned(piece.color, square):
                continue
            entry = {
                "piece": f"{'White' if piece.color else 'Black'} {PIECE_NAME[piece.piece_type]}",
                "square": chess.square_name(square),
                "attacked_by": [
                    f"{PIECE_NAME[board.piece_at(a).piece_type]} on {chess.square_name(a)}"
                    for a in attackers
                ],
                "defended_by": [
                    f"{PIECE_NAME[board.piece_at(d).piece_type]} on {chess.square_name(d)}"
                    for d in board.attackers(piece.color, square)
                ],
            }
            if board.is_pinned(piece.color, square):
                entry["pinned"] = True
            contested.append(entry)

        checks = []
        for mv in board.legal_moves:
            if board.gives_check(mv):
                checks.append(board.san(mv))
            if len(checks) >= 8:
                break
        self._note_sans(checks)

        white_mat, black_mat = _material(board)
        return {
            "side_to_move": "White" if board.turn else "Black",
            "material_points": {"white": white_mat, "black": black_mat},
            "contested_or_pinned_pieces": contested,
            "checks_available_to_side_to_move": checks,
            "castling_rights": board.castling_xfen() if hasattr(board, "castling_xfen") else None,
        }


# --------------------------------------------------------------------------- #
# Tool schemas + dispatch for the agent loop                                   #
# --------------------------------------------------------------------------- #

TOOL_SCHEMAS: list[dict] = [
    {
        "name": "engine_lines",
        "description": (
            "Get the engine's top moves and main lines for any position. Use this to "
            "see the best plans for the side to move. Evals are from White's point of view."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "fen": {"type": "string", "description": "FEN of the position to analyse."},
                "multipv": {"type": "integer", "description": "How many top moves to return (1-8, default 4)."},
            },
            "required": ["fen"],
        },
    },
    {
        "name": "evaluate_move",
        "description": (
            "Judge one specific candidate move in a position: whether it's the engine's "
            "best, how much it loses compared with best play, and the opponent's strongest "
            "reply line. Use this to test 'what if …?' ideas and the student's move."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "fen": {"type": "string", "description": "FEN of the position before the move."},
                "move": {"type": "string", "description": "The move to test, in SAN (Nf3) or UCI (g1f3)."},
            },
            "required": ["fen", "move"],
        },
    },
    {
        "name": "play_line",
        "description": (
            "Replay a sequence of moves from a position, ply by ply, with capture/check "
            "annotations, the material swing, the final position's FEN and its evaluation. "
            "ALWAYS verify a line with this before citing it in your answer — if a move in "
            "it is illegal you'll be told exactly where."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "fen": {"type": "string", "description": "FEN to start from."},
                "moves": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Moves in SAN, in order, alternating sides.",
                },
            },
            "required": ["fen", "moves"],
        },
    },
    {
        "name": "threats",
        "description": (
            "What is the opponent threatening in this position, and which pieces (both "
            "sides) are hanging or attacked by something cheaper? Great for answering "
            "'what was the threat?' and for checking whether a move ignored one."
        ),
        "input_schema": {
            "type": "object",
            "properties": {"fen": {"type": "string", "description": "FEN of the position."}},
            "required": ["fen"],
        },
    },
    {
        "name": "board_geometry",
        "description": (
            "Static board facts: every piece that is attacked or pinned, with its exact "
            "attackers and defenders, plus available checks and material count. Use this to "
            "confirm a tactic's geometry (fork targets, pins, undefended pieces) before "
            "naming it."
        ),
        "input_schema": {
            "type": "object",
            "properties": {"fen": {"type": "string", "description": "FEN of the position."}},
            "required": ["fen"],
        },
    },
]


def dispatch_tool(toolbox: ChessToolbox, name: str, tool_input: dict) -> dict:
    """Route one agent tool call to the toolbox. Returns a JSON-able dict."""
    try:
        if name == "engine_lines":
            return toolbox.engine_lines(
                tool_input.get("fen", ""), multipv=tool_input.get("multipv") or 4
            )
        if name == "evaluate_move":
            return toolbox.evaluate_move(tool_input.get("fen", ""), tool_input.get("move", ""))
        if name == "play_line":
            return toolbox.play_line(tool_input.get("fen", ""), tool_input.get("moves") or [])
        if name == "threats":
            return toolbox.threats(tool_input.get("fen", ""))
        if name == "board_geometry":
            return toolbox.board_geometry(tool_input.get("fen", ""))
        return {"error": f"unknown tool: {name}"}
    except Exception as exc:  # a tool bug must not kill the whole coaching run
        return {"error": f"tool {name} failed: {exc}"}
