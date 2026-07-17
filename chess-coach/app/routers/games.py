"""Game (PGN) endpoints."""

from __future__ import annotations

import hashlib
from dataclasses import asdict
from typing import Literal

import chess.engine
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..db import Database, get_database
from ..engine import EngineService, get_engine_service
from ..evidence import EvidencePacketBuilder
from ..game_analysis import GameAnalysis, analyse_game, analysis_from_dict
from ..mistakes import select_top_mistakes
from ..pgn import PgnError, parse_pgn

router = APIRouter(prefix="/games", tags=["games"])


def _analysis_key(pgn: str, depth: int, multipv: int, side: str) -> str:
    raw = f"analysis|v1|{depth}|{multipv}|{side}|{pgn}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _get_analysis(
    pgn: str,
    depth: int,
    multipv: int,
    side: str,
    engine: EngineService,
    db: Database,
) -> GameAnalysis:
    """Parse + analyse a game, using the SQLite cache to skip re-running the
    engine for identical (pgn, depth, multipv, side) requests.

    Raises PgnError (bad PGN) and engine errors to the caller.
    """
    parsed = parse_pgn(pgn)  # validate every time; cheap
    key = _analysis_key(pgn, depth, multipv, side)
    cached = db.get_analysis(key)
    if cached is not None:
        return analysis_from_dict(cached)

    result = analyse_game(parsed, engine, depth=depth, multipv=multipv, side=side)
    db.put_analysis(key, asdict(result))
    return result


class ParsePgnRequest(BaseModel):
    pgn: str = Field(..., description="Raw PGN text of a single game.")


class PositionModel(BaseModel):
    ply: int = Field(..., description="1-based half-move index.")
    move_number: int = Field(..., description="Full-move number.")
    side_to_move: str = Field(..., description="'white' or 'black' — the mover.")
    fen_before: str
    san: str
    uci: str
    fen_after: str


class ParseGameResponse(BaseModel):
    event: str | None
    white: str | None
    black: str | None
    result: str | None
    num_moves: int = Field(..., description="Number of half-moves (plies) played.")
    final_fen: str
    moves_san: list[str]
    positions: list[PositionModel]


@router.post("/parse", response_model=ParseGameResponse)
def parse_game(req: ParsePgnRequest) -> dict:
    """Parse raw PGN into structured game metadata, moves, and per-ply positions.

    Malformed or illegal PGNs return HTTP 400 with a clear message rather than
    crashing.
    """
    try:
        parsed = parse_pgn(req.pgn)
    except PgnError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return asdict(parsed)


# --------------------------------------------------------------------------- #
# POST /games/analyse — engine-backed per-move analysis                        #
# --------------------------------------------------------------------------- #


class AnalyseGameRequest(BaseModel):
    pgn: str = Field(..., description="Raw PGN text of a single game.")
    depth: int = Field(14, ge=1, le=30, description="Search depth (plies).")
    multipv: int = Field(
        3, ge=1, le=10, description="Principal variations kept per position."
    )
    side: Literal["white", "black", "both"] = Field(
        "both", description="Which side's moves to analyse."
    )


class EvalScoreModel(BaseModel):
    cp: int | None = Field(None, description="Centipawns from the mover's POV.")
    mate: int | None = Field(None, description="Mate distance from the mover's POV.")


class AnalysisLineModel(BaseModel):
    rank: int
    move: str
    san: str
    score_cp: int | None
    mate: int | None
    pv_uci: list[str]
    pv_san: list[str]


class AnalysedMoveModel(BaseModel):
    ply: int
    move_number: int
    side: str
    san: str
    uci: str
    fen_before: str
    fen_after: str
    best_move_uci: str | None
    best_move_san: str | None
    is_best_move: bool
    eval_before: EvalScoreModel
    eval_after: EvalScoreModel
    eval_loss_cp: int = Field(
        ..., description="eval_before - eval_after (mover POV), clamped >= 0."
    )
    classification: str = Field(
        ..., description="ok | inaccuracy | mistake | blunder | missed_mate | "
        "allowed_mate | tablebase_error"
    )
    lines_before: list[AnalysisLineModel]
    played_continuation_uci: list[str] = Field(
        default_factory=list, description="Opponent's best reply line after the move."
    )
    played_continuation_san: list[str] = Field(default_factory=list)


class GameSummaryModel(BaseModel):
    event: str | None
    white: str | None
    black: str | None
    result: str | None
    num_moves: int
    final_fen: str
    depth: int
    multipv: int
    side: str
    analysed_move_count: int


class AnalyseGameResponse(BaseModel):
    game_summary: GameSummaryModel
    analysed_moves: list[AnalysedMoveModel]


@router.post("/analyse", response_model=AnalyseGameResponse)
def analyse_game_endpoint(
    req: AnalyseGameRequest,
    engine: EngineService = Depends(get_engine_service),
    db: Database = Depends(get_database),
) -> dict:
    """Run deterministic, engine-backed per-move analysis over a game.

    Results are cached in SQLite, so an identical request returns without
    re-running Stockfish. Scores are normalized to the mover's perspective; see
    ``app.game_analysis``.
    """
    try:
        result = _get_analysis(req.pgn, req.depth, req.multipv, req.side, engine, db)
    except PgnError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except (FileNotFoundError, PermissionError, chess.engine.EngineError) as exc:
        raise HTTPException(
            status_code=503, detail=f"Engine unavailable: {exc}"
        ) from exc

    return asdict(result)


# --------------------------------------------------------------------------- #
# POST /games/mistakes — top mistakes, ranked                                  #
# --------------------------------------------------------------------------- #


class MistakesRequest(BaseModel):
    pgn: str = Field(..., description="Raw PGN text of a single game.")
    depth: int = Field(14, ge=1, le=30)
    multipv: int = Field(3, ge=1, le=10)
    side: Literal["white", "black", "both"] = Field("both")
    limit: int = Field(5, ge=1, le=50, description="Max mistakes to return.")


class MistakeModel(BaseModel):
    move_number: int
    ply: int
    side: str
    classification: str
    played_san: str
    played_uci: str
    best_san: str | None
    best_uci: str | None
    eval_before: EvalScoreModel
    eval_after: EvalScoreModel
    eval_loss_cp: int
    best_line_san: list[str]
    best_line_uci: list[str]
    played_line_san: list[str]
    played_line_uci: list[str]
    fen_before: str
    fen_after: str


class MistakesResponse(BaseModel):
    game_summary: GameSummaryModel
    mistakes: list[MistakeModel]


@router.post("/mistakes", response_model=MistakesResponse)
def mistakes_endpoint(
    req: MistakesRequest,
    engine: EngineService = Depends(get_engine_service),
    db: Database = Depends(get_database),
) -> dict:
    """Return the top mistakes of a game, ranked by severity and eval loss.

    Only moves classified above ``ok`` are returned. Each mistake ships the
    engine's best line and the played-move's continuation (its punishment line)
    so downstream coaching can explain it without re-deriving anything.
    """
    try:
        analysis = _get_analysis(req.pgn, req.depth, req.multipv, req.side, engine, db)
    except PgnError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except (FileNotFoundError, PermissionError, chess.engine.EngineError) as exc:
        raise HTTPException(
            status_code=503, detail=f"Engine unavailable: {exc}"
        ) from exc

    top = select_top_mistakes(analysis.analysed_moves, req.limit)

    mistakes = []
    for m in top:
        best_line = m.lines_before[0] if m.lines_before else None
        mistakes.append(
            MistakeModel(
                move_number=m.move_number,
                ply=m.ply,
                side=m.side,
                classification=m.classification,
                played_san=m.san,
                played_uci=m.uci,
                best_san=m.best_move_san,
                best_uci=m.best_move_uci,
                eval_before=EvalScoreModel(cp=m.eval_before.cp, mate=m.eval_before.mate),
                eval_after=EvalScoreModel(cp=m.eval_after.cp, mate=m.eval_after.mate),
                eval_loss_cp=m.eval_loss_cp,
                best_line_san=best_line.pv_san if best_line else [],
                best_line_uci=best_line.pv_uci if best_line else [],
                # Full played line from fen_before: the move, then the refutation.
                played_line_san=[m.san, *m.played_continuation_san],
                played_line_uci=[m.uci, *m.played_continuation_uci],
                fen_before=m.fen_before,
                fen_after=m.fen_after,
            )
        )

    return MistakesResponse(
        game_summary=GameSummaryModel(**asdict(analysis.game_summary)),
        mistakes=mistakes,
    ).model_dump()


# --------------------------------------------------------------------------- #
# POST /games/evidence-packets — verified packets for AI coaching              #
# --------------------------------------------------------------------------- #


class EvidencePacketsRequest(BaseModel):
    pgn: str = Field(..., description="Raw PGN text of a single game.")
    depth: int = Field(14, ge=1, le=30)
    multipv: int = Field(3, ge=1, le=10)
    side: Literal["white", "black", "both"] = Field("both")
    limit: int = Field(5, ge=1, le=50, description="Max packets to return.")


class MoveRefModel(BaseModel):
    san: str
    uci: str


class MotifModel(BaseModel):
    label: str
    confidence: Literal["low", "medium", "high"]


class EvidencePacketModel(BaseModel):
    mistake_id: str
    move_label: str
    classification: str
    fen_before: str
    fen_after: str
    played_move: MoveRefModel
    best_move: MoveRefModel | None
    eval_before: EvalScoreModel
    eval_after: EvalScoreModel
    eval_loss_cp: int
    engine_best_line: list[str]
    engine_punishment_line: list[str]
    main_reason: str
    punishment_facts: dict
    verified_board_facts: list[dict]
    candidate_motifs: list[MotifModel]
    confidence: Literal["low", "medium", "high"]
    allowed_claims: list[str]


class EvidencePacketsResponse(BaseModel):
    game_summary: GameSummaryModel
    evidence_packets: list[EvidencePacketModel]


@router.post("/evidence-packets", response_model=EvidencePacketsResponse)
def evidence_packets_endpoint(
    req: EvidencePacketsRequest,
    engine: EngineService = Depends(get_engine_service),
    db: Database = Depends(get_database),
) -> dict:
    """Build verified evidence packets for the top mistakes of a game.

    Each packet is the complete, deterministic fact set for one mistake — the
    ONLY information a downstream coaching LLM is permitted to use.
    """
    try:
        analysis = _get_analysis(req.pgn, req.depth, req.multipv, req.side, engine, db)
    except PgnError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except (FileNotFoundError, PermissionError, chess.engine.EngineError) as exc:
        raise HTTPException(
            status_code=503, detail=f"Engine unavailable: {exc}"
        ) from exc

    builder = EvidencePacketBuilder()
    top = select_top_mistakes(analysis.analysed_moves, req.limit)
    packets = [builder.build(move) for move in top]

    return {
        "game_summary": asdict(analysis.game_summary),
        "evidence_packets": packets,
    }
