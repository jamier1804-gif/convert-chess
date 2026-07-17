"""Coaching endpoints — thin HTTP shell around :class:`app.coach.CoachService`.

All chess understanding lives in the service (agent + grounding gate). These
endpoints validate input, run the deterministic single-move analysis that seeds
the agent's briefing, and cache finished answers in SQLite so a repeat request
never re-invokes the engine or the LLM.
"""

from __future__ import annotations

import hashlib
import json
import logging
import time

import chess
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..analysis import AnalysisPipeline
from ..analysis.contrast import generate_contrast
from ..analysis.game_review import (
    GAME_REVIEW_VERSION,
    build_game_review,
    resolve_options,
)
from ..analysis.question_service import QuestionService
from ..coach import (
    _MISTAKE_CLASSES,
    CoachService,
    get_coach_service,
    move_label,
)
from ..db import Database, get_database
from ..engine import EngineService, get_engine_service
from ..game_analysis import analyse_single_move

logger = logging.getLogger("coach")
router = APIRouter(prefix="/coach", tags=["coach"])

# Bump to invalidate cached answers when prompts/gate change behaviour.
COACH_PIPELINE_VERSION = "deterministic-positional-report-13"


def _cache_key(kind: str, payload: dict, provider: str) -> str:
    raw = json.dumps(
        {"kind": kind, "v": COACH_PIPELINE_VERSION, "provider": provider, **payload},
        sort_keys=True,
        default=str,
    )
    return f"{kind}:" + hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _provider_name(coach: CoachService) -> str:
    return coach.runner.model if coach.runner else "fallback"


# --------------------------------------------------------------------------- #
# Structured explanation for a single reviewed move                            #
# --------------------------------------------------------------------------- #


class ExplainMoveRequest(BaseModel):
    fen_before: str = Field(..., description="FEN of the position before the move.")
    played_uci: str = Field(..., description="UCI of the move actually played.")
    player_rating: int = Field(1200, ge=100, le=3500)
    tone: str = Field("serious")
    depth: int = Field(16, ge=1, le=30)
    multipv: int = Field(3, ge=1, le=10)
    # Whose move is being explained. "opponent" flips every second-person
    # sentence ("your opponent's g5" instead of "you played g5").
    mover: str = Field("user", pattern="^(user|opponent)$")


class ExplainMoveResponse(BaseModel):
    explanation: str
    move_label: str
    classification: str
    is_mistake: bool
    best_move_san: str | None = None
    analysis_report: dict | None = None
    narration: dict | None = None


def _normalise_tone(tone: str) -> str:
    if tone in ("roast", "funny"):
        return "roast"
    return "serious"


@router.post("/explain-move", response_model=ExplainMoveResponse)
def explain_move(
    req: ExplainMoveRequest,
    coach: CoachService = Depends(get_coach_service),
    engine: EngineService = Depends(get_engine_service),
) -> dict:
    """Coach explanation of the exact move the user is reviewing."""
    tone = _normalise_tone(req.tone)

    try:
        report = AnalysisPipeline(engine).analyse_move(
            req.fen_before,
            req.played_uci,
            depth=req.depth,
            multipv=req.multipv,
            mover=req.mover,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    # Keep the public service seam stable while the implementation now dispatches
    # AnalysisReport objects to the tool-free narrator.
    explanation = coach.explain_move(report, player_rating=req.player_rating, tone=tone)
    board = chess.Board(report.fen_before)
    dots = "." if report.side == "white" else "..."
    suffix = {"blunder": "??", "allowed_mate": "??", "missed_mate": "??", "mistake": "?", "inaccuracy": "?!"}.get(report.classification, "")
    label = f"{board.fullmove_number}{dots}{report.played_move}{suffix}"
    payload = {
        "explanation": explanation,
        "move_label": label,
        "classification": report.classification,
        "is_mistake": report.classification in _MISTAKE_CLASSES,
        "best_move_san": report.best_move,
        "analysis_report": report.to_dict(),
        "narration": coach.last_narration,
    }
    return payload


# --------------------------------------------------------------------------- #
# Facts-only diagnosis (no LLM call) — feeds the diagnosis-mode pattern layer  #
# --------------------------------------------------------------------------- #


class DiagnoseMoveRequest(BaseModel):
    fen_before: str = Field(..., description="FEN of the position before the move.")
    played_uci: str = Field(..., description="UCI of the move actually played.")
    depth: int = Field(15, ge=1, le=30)
    multipv: int = Field(3, ge=1, le=10)
    mover: str = Field("user", pattern="^(user|opponent)$")


class DiagnoseMoveResponse(BaseModel):
    analysis_report: dict


@router.post("/diagnose-move", response_model=DiagnoseMoveResponse)
def diagnose_move(
    req: DiagnoseMoveRequest,
    engine: EngineService = Depends(get_engine_service),
) -> dict:
    """Deterministic board-event + thinking-error facts for one move.

    Runs the same pipeline as /explain-move but skips the LLM narration step
    entirely — diagnosis mode's pattern aggregation needs the structured
    ``validated_cause`` / ``thinking_error`` / ``severity`` fields, not prose,
    and shouldn't pay an LLM call (or budget) to get them.
    """
    try:
        report = AnalysisPipeline(engine).analyse_move(
            req.fen_before,
            req.played_uci,
            depth=req.depth,
            multipv=req.multipv,
            mover=req.mover,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"analysis_report": report.to_dict()}


class ContrastPositionRequest(BaseModel):
    fen_before: str = Field(..., description="FEN of the position before the move.")
    played_uci: str = Field(..., description="UCI of the move actually played.")
    depth: int = Field(14, ge=1, le=24)
    multipv: int = Field(3, ge=1, le=10)


class ContrastPositionResponse(BaseModel):
    contrast: dict | None
    thinking_error: str | None


@router.post("/contrast-position", response_model=ContrastPositionResponse)
def contrast_position(
    req: ContrastPositionRequest,
    engine: EngineService = Depends(get_engine_service),
) -> dict:
    """A minimal, Stockfish-verified variant of this position where the SAME
    move the player played is now safe — see app/analysis/contrast.py. Only
    a handful of thinking-error categories have a deterministic recipe; for
    everything else (or when no candidate mutation validates) ``contrast`` is
    null rather than a guessed position.
    """
    try:
        report = AnalysisPipeline(engine).analyse_move(
            req.fen_before, req.played_uci, depth=req.depth, multipv=req.multipv
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    thinking_error_type = report.thinking_error.type if report.thinking_error else None
    contrast = None
    if thinking_error_type:
        contrast = generate_contrast(
            fen_before=req.fen_before,
            played_uci=req.played_uci,
            thinking_error_type=thinking_error_type,
            material_tactic=report.material_tactic,
            engine=engine,
            depth=req.depth,
        )
    return {"contrast": contrast, "thinking_error": thinking_error_type}


# --------------------------------------------------------------------------- #
# Staged full-game review                                                      #
# --------------------------------------------------------------------------- #


class GameReviewStyle(BaseModel):
    level: str = "intermediate"
    max_words: int = Field(220, ge=30, le=500)


class GameReviewOptions(BaseModel):
    """Review mode preset, individually overridable per field (None = preset)."""

    mode: str = Field("balanced", pattern="^(fast|balanced|deep)$")
    max_critical_moments: int | None = Field(None, ge=1, le=10)
    shallow_depth: int | None = Field(None, ge=6, le=14)
    deep_depth: int | None = Field(None, ge=10, le=24)
    multipv: int | None = Field(None, ge=1, le=10)
    max_analyzed_plies: int | None = Field(None, ge=20, le=400)


class GameReviewRequest(BaseModel):
    pgn: str = Field(..., min_length=1, max_length=100_000)
    initial_fen: str | None = None
    style: GameReviewStyle = Field(default_factory=GameReviewStyle)
    options: GameReviewOptions = Field(default_factory=GameReviewOptions)


class GameReviewResponse(BaseModel):
    game_review_report: dict
    summary: str
    critical_moments: list
    themes: list
    metadata: dict


_REVIEW_PAYLOAD_KEYS = {"game_review_report", "summary", "critical_moments", "themes", "metadata"}


def _valid_cached_review(payload: object) -> bool:
    """A stale/malformed cache row must be ignored, never returned or raised."""
    return (
        isinstance(payload, dict)
        and _REVIEW_PAYLOAD_KEYS <= set(payload)
        and isinstance(payload.get("metadata"), dict)
        and isinstance(payload.get("critical_moments"), list)
        and isinstance(payload.get("themes"), list)
    )


@router.post("/game-review", response_model=GameReviewResponse)
def game_review(
    req: GameReviewRequest,
    coach: CoachService = Depends(get_coach_service),
    engine: EngineService = Depends(get_engine_service),
    db: Database = Depends(get_database),
) -> dict:
    """Shallow-scan the whole game, deep-analyse the turning points, narrate."""
    from ..config import get_settings
    from ..explanation.narrator import build_narrator, validate_followup_response

    provider = _provider_name(coach)
    # Key on the resolved (effective) options so mode presets and equivalent
    # explicit overrides share one cache entry, while any option change misses.
    effective = resolve_options(
        req.options.mode,
        shallow_depth=req.options.shallow_depth,
        deep_depth=req.options.deep_depth,
        max_critical_moments=req.options.max_critical_moments,
        multipv=req.options.multipv,
        max_analyzed_plies=req.options.max_analyzed_plies,
    )
    key = _cache_key(
        "game-review",
        {
            "pgn": req.pgn,
            "initial_fen": req.initial_fen,
            "style": req.style.model_dump(),
            "options": effective.to_dict(),
            "review_version": GAME_REVIEW_VERSION,
        },
        provider,
    )
    try:
        cached = db.get_analysis(key)
    except Exception:
        logger.exception("game-review cache read failed")
        cached = None
    if _valid_cached_review(cached):
        cached["metadata"]["cache"] = {
            "hit": True,
            "created_at": cached["metadata"].get("created_at"),
        }
        return cached

    try:
        review = build_game_review(
            req.pgn,
            engine,
            initial_fen=req.initial_fen,
            mode=req.options.mode,
            shallow_depth=req.options.shallow_depth,
            deep_depth=req.options.deep_depth,
            max_critical_moments=req.options.max_critical_moments,
            multipv=req.options.multipv,
            max_analyzed_plies=req.options.max_analyzed_plies,
        )
    except ValueError as exc:  # PgnError subclasses ValueError
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:  # engine crash/timeout — structured, no stack trace
        logger.exception("game review failed")
        raise HTTPException(
            status_code=502, detail="The engine could not complete this review."
        ) from exc

    # Narration cost guard: one LLM budget for the whole review (default 0 =
    # pure templates). The summary is narrated first; remaining budget may
    # polish critical-moment cards. Never one call per move.
    t_summary = time.perf_counter()
    narrator = build_narrator(llm_budget=get_settings().max_llm_calls_per_review)
    summary = narrator.game_review(review, req.style.level, req.style.max_words)
    summary_narration = narrator.last_narration
    for moment in review["critical_moments"]:
        if not narrator.can_call_llm():
            break
        moment["explanation"] = narrator.polish_text(
            moment["explanation"],
            lambda text, m=moment: validate_followup_response(text, m),
        )
    review["summary"] = summary
    review["metadata"]["timing_ms"]["summary"] = round((time.perf_counter() - t_summary) * 1000)
    review["metadata"]["narration"] = {
        **summary_narration,
        "llm_calls_used": narrator.llm_calls_used,
        "llm_budget": narrator.llm_budget,
    }
    review["metadata"]["narration_usage"] = narrator.usage_summary()
    review["metadata"]["cache"] = {
        "hit": False,
        "created_at": review["metadata"]["created_at"],
    }
    payload = {
        "game_review_report": review,
        "summary": summary,
        "critical_moments": review["critical_moments"],
        "themes": review["themes"],
        "metadata": review["metadata"],
    }
    try:
        db.put_analysis(key, payload)
    except Exception:
        logger.exception("game-review cache write failed")
    return payload


# --------------------------------------------------------------------------- #
# Grounded chat                                                               #
# --------------------------------------------------------------------------- #


class ChatMessage(BaseModel):
    role: str
    content: str


class ContextPosition(BaseModel):
    fen: str
    label: str = "a related position"


class ChatRequestModel(BaseModel):
    fen: str = Field(..., description="FEN of the position the question is about.")
    played_move: str | None = Field(
        None, description="Optional UCI of the reviewed move played from this FEN."
    )
    question: str = Field(..., min_length=1, max_length=2000)
    conversation_history: list[ChatMessage] = Field(default_factory=list)
    context_positions: list[ContextPosition] = Field(
        default_factory=list,
        description="Extra positions the user has on the board (explored lines).",
    )
    player_rating: int = Field(1200, ge=100, le=3500)
    tone: str = Field("serious")
    depth: int = Field(16, ge=1, le=30)
    multipv: int = Field(3, ge=1, le=10)
    mover: str = Field("user", pattern="^(user|opponent)$")


class ChatResponseModel(BaseModel):
    answer: str


class QuestionStyle(BaseModel):
    level: str = "intermediate"
    max_words: int = Field(160, ge=30, le=500)


class QuestionRequest(BaseModel):
    fen: str
    move_played: str | None = None
    selected_move: str | None = None
    user_question: str = Field(..., min_length=1, max_length=2000)
    previous_analysis_report: dict | None = None
    game_context: dict | None = None
    style: QuestionStyle = Field(default_factory=QuestionStyle)
    depth: int = Field(16, ge=1, le=30)
    multipv: int = Field(5, ge=1, le=10)


class QuestionResponse(BaseModel):
    question_type: str
    answer: str
    report: dict
    analysis_report: dict | None = None
    evidence: list
    confidence: float
    route: dict
    narration: dict | None = None


@router.post("/question", response_model=QuestionResponse)
def question(
    req: QuestionRequest,
    coach: CoachService = Depends(get_coach_service),
    engine: EngineService = Depends(get_engine_service),
) -> dict:
    """Route a follow-up, build deterministic evidence, then narrate it."""
    from ..explanation.narrator import build_narrator

    service = QuestionService(engine, build_narrator())
    try:
        return service.answer(
            fen=req.fen,
            move_played=req.move_played,
            selected_move=req.selected_move,
            user_question=req.user_question,
            previous_analysis_report=req.previous_analysis_report,
            game_context=req.game_context,
            level=req.style.level,
            max_words=req.style.max_words,
            depth=req.depth,
            multipv=req.multipv,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/chat", response_model=ChatResponseModel)
def chat(
    req: ChatRequestModel,
    coach: CoachService = Depends(get_coach_service),
    engine: EngineService = Depends(get_engine_service),
) -> dict:
    """Answer a follow-up question, grounded in the agent's own engine research."""
    tone = _normalise_tone(req.tone)
    history = [m.model_dump() for m in req.conversation_history]
    contexts = [c.model_dump() for c in req.context_positions]

    move = None
    if req.played_move:
        try:
            move = analyse_single_move(
                req.fen, req.played_move, engine, depth=req.depth, multipv=req.multipv
            )
        except ValueError:
            # The move isn't legal at this FEN (e.g. an explored board was sent):
            # answer about the position itself instead of failing the request.
            move = None

    try:
        answer = coach.chat(
            question=req.question,
            fen=req.fen,
            move=move,
            history=history,
            context_positions=contexts,
            player_rating=req.player_rating,
            tone=tone,
            mover=req.mover,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid FEN: {exc}") from exc

    payload = {"answer": answer}
    return payload


# --------------------------------------------------------------------------- #
# Legacy: explain from an evidence packet (full-game review pipeline)          #
# --------------------------------------------------------------------------- #


class ExplainRequest(BaseModel):
    evidence_packet: dict = Field(
        ..., description="A verified evidence packet from /games/evidence-packets."
    )
    player_rating: int = Field(1200, ge=100, le=3500)
    tone: str = Field("serious")


@router.post("/explain", response_model=ExplainMoveResponse)
def explain(
    req: ExplainRequest,
    coach: CoachService = Depends(get_coach_service),
    engine: EngineService = Depends(get_engine_service),
    db: Database = Depends(get_database),
) -> dict:
    """Explain a mistake identified by the game pipeline (packet → same agent)."""
    packet = req.evidence_packet
    fen_before = packet.get("fen_before")
    played = (packet.get("played_move") or {}).get("uci")
    if not fen_before or not played:
        raise HTTPException(
            status_code=400,
            detail="evidence_packet must contain fen_before and played_move.uci.",
        )
    inner = ExplainMoveRequest(
        fen_before=str(fen_before),
        played_uci=str(played),
        player_rating=req.player_rating,
        tone=req.tone,
    )
    return explain_move(inner, coach=coach, engine=engine)
