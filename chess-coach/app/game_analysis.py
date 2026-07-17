"""Deterministic, engine-backed full-game analysis.

Combines the PGN parser with the Stockfish adapter to produce a structured,
per-move analysis. No human coaching text is generated here — this is the
verified facts layer only.

Perspective & eval-loss convention
----------------------------------
Every eval is expressed from the **moving player's perspective**:

* ``eval_before`` — the best eval the mover could achieve in the position
  before their move (the engine's top line at ``fen_before``).
* ``eval_after``  — the eval of the position the mover actually reached, still
  from the mover's POV. Because it's the opponent's turn at ``fen_after``, this
  is the *negation* of the opponent's best eval there.
* ``eval_loss_cp`` = ``eval_before − eval_after``, clamped to ``>= 0``. A move
  equal to the engine's best loses ~0; a blunder loses a lot.

Mate scores are folded onto a unified integer scale (``MATE_SCORE ≈ 100000``,
reduced by distance to mate) so the subtraction is always well-defined. The
loss is clamped at 0 because ``eval_before`` and ``eval_after`` come from two
independent searches whose small disagreements could otherwise yield tiny
negative "losses".
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal, Optional

import chess

from .engine import EngineLine, EngineService
from .evidence import defender_escape_narration, locate_fork_node
from .mistakes import MistakeClassifier
from .pgn import ParsedGame

MATE_SCORE = 100_000
_MATE_BAND = 1_000  # unified values beyond this margin represent forced mates

Side = Literal["white", "black", "both"]


@dataclass
class EvalScore:
    cp: Optional[int]  # centipawns from the mover's POV, or None if mate
    mate: Optional[int]  # mate distance from the mover's POV, or None


@dataclass
class AnalysedMove:
    ply: int
    move_number: int
    side: str  # "white" | "black"
    san: str
    uci: str
    fen_before: str
    fen_after: str
    best_move_uci: Optional[str]
    best_move_san: Optional[str]
    is_best_move: bool
    eval_before: EvalScore
    eval_after: EvalScore
    eval_loss_cp: int
    lines_before: list[EngineLine]  # MultiPV evidence from the pre-move position
    # Opponent's best reply sequence after the played move (the punishment /
    # refutation line). Empty when the played move ended the game.
    played_continuation_uci: list[str] = field(default_factory=list)
    played_continuation_san: list[str] = field(default_factory=list)
    # Engine-backed "why the defender can't save the won piece" narration, set
    # when the best line wins an undefended piece behind a double attack.
    defender_escape: Optional[str] = None
    classification: str = "ok"


@dataclass
class GameSummary:
    event: Optional[str]
    white: Optional[str]
    black: Optional[str]
    result: Optional[str]
    num_moves: int
    final_fen: str
    depth: int
    multipv: int
    side: str
    analysed_move_count: int


@dataclass
class GameAnalysis:
    game_summary: GameSummary
    analysed_moves: list[AnalysedMove]


def analysis_from_dict(data: dict) -> GameAnalysis:
    """Reconstruct a GameAnalysis from its ``dataclasses.asdict`` form.

    Used to rehydrate a cached analysis so the mistakes/evidence pipelines can
    operate on real dataclasses without re-running the engine.
    """
    summary = GameSummary(**data["game_summary"])
    moves = [
        AnalysedMove(
            ply=m["ply"],
            move_number=m["move_number"],
            side=m["side"],
            san=m["san"],
            uci=m["uci"],
            fen_before=m["fen_before"],
            fen_after=m["fen_after"],
            best_move_uci=m["best_move_uci"],
            best_move_san=m["best_move_san"],
            is_best_move=m["is_best_move"],
            eval_before=EvalScore(**m["eval_before"]),
            eval_after=EvalScore(**m["eval_after"]),
            eval_loss_cp=m["eval_loss_cp"],
            lines_before=[EngineLine(**line) for line in m["lines_before"]],
            played_continuation_uci=list(m.get("played_continuation_uci", [])),
            played_continuation_san=list(m.get("played_continuation_san", [])),
            defender_escape=m.get("defender_escape"),
            classification=m.get("classification", "ok"),
        )
        for m in data["analysed_moves"]
    ]
    return GameAnalysis(game_summary=summary, analysed_moves=moves)


def _unified(cp: Optional[int], mate: Optional[int]) -> int:
    """Collapse (cp, mate) into a single signed integer for comparison."""
    if mate is not None:
        return (MATE_SCORE - mate) if mate > 0 else (-MATE_SCORE - mate)
    return cp if cp is not None else 0


def _to_eval(unified: int) -> EvalScore:
    """Inverse of ``_unified`` — pick a cp or mate representation."""
    if unified > MATE_SCORE - _MATE_BAND:
        return EvalScore(cp=None, mate=MATE_SCORE - unified)
    if unified < -(MATE_SCORE - _MATE_BAND):
        return EvalScore(cp=None, mate=-MATE_SCORE - unified)
    return EvalScore(cp=unified, mate=None)


def _side_matches(side_to_move: str, wanted: Side) -> bool:
    return wanted == "both" or side_to_move == wanted


def analyse_game(
    parsed: ParsedGame,
    engine: EngineService,
    depth: int = 14,
    multipv: int = 3,
    side: Side = "both",
) -> GameAnalysis:
    """Analyse the moves of ``parsed`` played by ``side``."""
    classifier = MistakeClassifier()
    analysed: list[AnalysedMove] = []

    for pos in parsed.positions:
        if not _side_matches(pos.side_to_move, side):
            continue

        # 1) Best move + best achievable eval in the pre-move position.
        before = engine.analyse_fen(pos.fen_before, depth=depth, multipv=multipv)
        if before.lines:
            top = before.lines[0]
            best_move_uci: Optional[str] = top.move
            best_move_san: Optional[str] = top.san
            eval_before = EvalScore(cp=top.score_cp, mate=top.mate)
        else:  # defensive: non-terminal positions always have lines
            best_move_uci = best_move_san = None
            eval_before = EvalScore(cp=0, mate=None)

        before_unified = _unified(eval_before.cp, eval_before.mate)

        # 2) Eval of the position the mover actually reached (mover POV), plus
        #    the opponent's best reply line (the punishment / refutation).
        after_unified, cont_uci, cont_san = _analyse_after(pos.fen_after, engine, depth)
        eval_after = _to_eval(after_unified)

        eval_loss = max(0, before_unified - after_unified)

        move = AnalysedMove(
            ply=pos.ply,
            move_number=pos.move_number,
            side=pos.side_to_move,
            san=pos.san,
            uci=pos.uci,
            fen_before=pos.fen_before,
            fen_after=pos.fen_after,
            best_move_uci=best_move_uci,
            best_move_san=best_move_san,
            is_best_move=(best_move_uci == pos.uci),
            eval_before=eval_before,
            eval_after=eval_after,
            eval_loss_cp=eval_loss,
            lines_before=before.lines,
            played_continuation_uci=cont_uci,
            played_continuation_san=cont_san,
        )
        move.classification = classifier.classify(move)
        if not move.is_best_move:
            move.defender_escape = _compute_defender_escape(
                engine,
                pos.fen_before,
                before.lines[0].pv_san if before.lines else [],
                depth,
            )
        analysed.append(move)

    summary = GameSummary(
        event=parsed.event,
        white=parsed.white,
        black=parsed.black,
        result=parsed.result,
        num_moves=parsed.num_moves,
        final_fen=parsed.final_fen,
        depth=depth,
        multipv=multipv,
        side=side,
        analysed_move_count=len(analysed),
    )
    return GameAnalysis(game_summary=summary, analysed_moves=analysed)


def analyse_single_move(
    fen_before: str,
    played_uci: str,
    engine: EngineService,
    depth: int = 14,
    multipv: int = 3,
) -> AnalysedMove:
    """Analyse ONE played move given only the position before it and the move.

    Mirrors the per-move logic of ``analyse_game`` so the same evidence packet /
    explanation pipeline can run for a single move the user is reviewing, without
    needing (or re-analysing) the whole PGN. Raises ``ValueError`` on a bad FEN
    or an illegal move.
    """
    board = chess.Board(fen_before)  # ValueError on bad FEN
    move = chess.Move.from_uci(played_uci)
    if move not in board.legal_moves:
        raise ValueError(f"{played_uci} is not legal in {fen_before}")

    side = "white" if board.turn == chess.WHITE else "black"
    move_number = board.fullmove_number
    # Public ply identity is one-based everywhere, matching ParsedPosition.ply.
    ply = (move_number - 1) * 2 + (1 if board.turn == chess.WHITE else 2)
    san = board.san(move)
    after_board = board.copy()
    after_board.push(move)
    fen_after = after_board.fen()

    before = engine.analyse_fen(fen_before, depth=depth, multipv=multipv)
    if before.lines:
        top = before.lines[0]
        best_move_uci: Optional[str] = top.move
        best_move_san: Optional[str] = top.san
        eval_before = EvalScore(cp=top.score_cp, mate=top.mate)
    else:
        best_move_uci = best_move_san = None
        eval_before = EvalScore(cp=0, mate=None)

    before_unified = _unified(eval_before.cp, eval_before.mate)
    after_unified, cont_uci, cont_san = _analyse_after(fen_after, engine, depth)
    eval_after = _to_eval(after_unified)

    analysed = AnalysedMove(
        ply=ply,
        move_number=move_number,
        side=side,
        san=san,
        uci=played_uci,
        fen_before=fen_before,
        fen_after=fen_after,
        best_move_uci=best_move_uci,
        best_move_san=best_move_san,
        is_best_move=(best_move_uci == played_uci),
        eval_before=eval_before,
        eval_after=eval_after,
        eval_loss_cp=max(0, before_unified - after_unified),
        lines_before=before.lines,
        played_continuation_uci=cont_uci,
        played_continuation_san=cont_san,
    )
    analysed.classification = MistakeClassifier().classify(analysed)
    if not analysed.is_best_move:
        analysed.defender_escape = _compute_defender_escape(
            engine,
            fen_before,
            before.lines[0].pv_san if before.lines else [],
            depth,
        )
    return analysed


def _analyse_after(
    fen_after: str, engine: EngineService, depth: int
) -> tuple[int, list[str], list[str]]:
    """Unified eval of ``fen_after`` from the *previous mover's* perspective,
    plus the opponent's best reply line (UCI, SAN).

    Returns an empty continuation for terminal positions.
    """
    board = chess.Board(fen_after)
    if board.is_checkmate():
        # The side to move is mated → the mover just delivered mate.
        return MATE_SCORE, [], []
    if board.is_game_over():
        # Stalemate, insufficient material, 75-move, fivefold → drawn.
        return 0, [], []

    after = engine.analyse_fen(fen_after, depth=depth, multipv=1)
    if not after.lines:
        return 0, [], []
    opp = after.lines[0]
    # Negate: the opponent's advantage is the mover's disadvantage.
    return -_unified(opp.score_cp, opp.mate), opp.pv_uci, opp.pv_san


def _compute_defender_escape(
    engine: EngineService,
    fen_before: str,
    best_pv_san: list[str],
    depth: int,
) -> Optional[str]:
    """Engine-backed "why the defender can't save the piece" narration.

    When the best line wins an undefended piece a few ply deep, re-search the
    fork node so the defender's real tries (and their refutations) come from a
    fresh MultiPV rather than static guesswork — this catches cases where a
    tempting "save both" move fails only to a multi-move tactic. Returns ``None``
    with no engine call whenever there's no such hidden-piece payoff.
    """
    fork = locate_fork_node(fen_before, best_pv_san)
    if fork is None:
        return None
    fork_fen, payoff_square, payoff_piece, setup_san = fork
    # A wider MultiPV here (than the game's default) reliably surfaces the
    # defender's "try to hold it" alternative, which often sits a few lines below
    # the concession; it's a single extra search at one node.
    fork_analysis = engine.analyse_fen(fork_fen, depth=depth, multipv=8)
    fork_lines = [line.pv_san for line in fork_analysis.lines]
    return defender_escape_narration(
        fork_fen, fork_lines, payoff_square, payoff_piece, setup_san
    )
