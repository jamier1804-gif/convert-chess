"""Engine analysis endpoints."""

from __future__ import annotations

from dataclasses import asdict

import chess.engine
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..engine import EngineService, get_engine_service

router = APIRouter(prefix="/engine", tags=["engine"])


class AnalysePositionRequest(BaseModel):
    fen: str = Field(..., description="Position to analyse, in FEN notation.")
    depth: int = Field(14, ge=1, le=30, description="Search depth (plies).")
    multipv: int = Field(
        1, ge=1, le=10, description="Number of principal variations to return."
    )


class EngineLineModel(BaseModel):
    rank: int = Field(..., description="1 = engine's top choice.")
    move: str = Field(..., description="First move of the line, UCI (e.g. 'e2e4').")
    san: str = Field(..., description="First move of the line, SAN (e.g. 'e4').")
    score_cp: int | None = Field(
        None,
        description="Centipawn eval from the side-to-move's perspective; "
        "None if a forced mate was found.",
    )
    mate: int | None = Field(
        None,
        description="Mate distance from the side-to-move's perspective "
        "(+N mover mates in N, -N mover is mated in N); None if not mate.",
    )
    pv_uci: list[str]
    pv_san: list[str]


class AnalysePositionResponse(BaseModel):
    fen: str
    depth: int
    lines: list[EngineLineModel]


@router.post("/analyse-position", response_model=AnalysePositionResponse)
def analyse_position(
    req: AnalysePositionRequest,
    engine: EngineService = Depends(get_engine_service),
) -> dict:
    """Analyse a single position with Stockfish.

    Scores are normalized to the side-to-move's perspective (positive = good for
    the player whose turn it is). See ``app.engine`` for the full convention.
    """
    try:
        result = engine.analyse_fen(req.fen, depth=req.depth, multipv=req.multipv)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid FEN: {exc}") from exc
    except (FileNotFoundError, PermissionError, chess.engine.EngineError) as exc:
        # Engine binary missing / not runnable / crashed.
        raise HTTPException(
            status_code=503, detail=f"Engine unavailable: {exc}"
        ) from exc

    return asdict(result)
