"""Optional chess knowledge providers.

These enrich existing deterministic reports with structured evidence — exact
tablebase results and opening identification. They never replace the
AnalysisPipeline, never call an LLM, and degrade to safe "unavailable" values
when unconfigured, so the app runs without any tablebase/opening files.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Any, Optional

import chess

from .opening import (
    OPENING_PHASE_MAX_PLY,
    OpeningProvider,
    opening_principles,
)
from .tablebase import MAX_TABLEBASE_PIECES, TablebaseProvider, engine_agreement

__all__ = [
    "MAX_TABLEBASE_PIECES",
    "OPENING_PHASE_MAX_PLY",
    "OpeningProvider",
    "TablebaseProvider",
    "build_move_knowledge",
    "engine_agreement",
    "get_opening_provider",
    "get_tablebase_provider",
    "knowledge_providers_status",
    "opening_principles",
]


@lru_cache
def get_tablebase_provider() -> TablebaseProvider:
    return TablebaseProvider()


@lru_cache
def get_opening_provider() -> OpeningProvider:
    return OpeningProvider()


def knowledge_providers_status() -> dict[str, str]:
    return {
        "tablebase": get_tablebase_provider().status(),
        "opening": get_opening_provider().status(),
    }


def build_move_knowledge(
    fen_before: str,
    side: str,
    tablebase: Optional[TablebaseProvider] = None,
) -> dict[str, Any]:
    """Knowledge block for a single-move report (no game history available).

    Tablebase evidence is attached only when the position is small enough to
    possibly be covered; opening principles only inside the opening phase.
    Opening *names* need the move history, so they are added by callers that
    have it (question flows via game_context, game review via the PGN).
    """
    knowledge: dict[str, Any] = {"tablebase": None, "opening": None, "opening_principles": None}
    try:
        board = chess.Board(fen_before)
    except ValueError:
        return knowledge
    if len(board.piece_map()) <= MAX_TABLEBASE_PIECES:
        knowledge["tablebase"] = (tablebase or get_tablebase_provider()).probe(fen_before)
    knowledge["opening_principles"] = opening_principles(fen_before, side=side)
    return knowledge
