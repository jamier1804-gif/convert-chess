"""Staged full-game review built on the single-move AnalysisPipeline."""

from __future__ import annotations

import hashlib
import logging
import time
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from typing import Any, Optional

import chess

from ..engine import EngineLine, EngineService
from ..game_analysis import EvalScore, MATE_SCORE, _to_eval, _unified
from ..mistakes import MistakeClassifier
from ..pgn import ParsedGame, parse_pgn
from .knowledge import (
    MAX_TABLEBASE_PIECES,
    get_opening_provider,
    get_tablebase_provider,
    knowledge_providers_status,
)
from .pipeline import AnalysisPipeline, _score

logger = logging.getLogger("game_review")

# Bump when the review shape changes so cached payloads are never mixed.
GAME_REVIEW_VERSION = "staged-game-review-3"

THEMES: dict[str, tuple[str, str]] = {
    "allows_mate": ("Allowed forced mate", "Before committing, check every forcing check and mating threat."),
    "misses_mate": ("Missed mating chances", "When the king is exposed, calculate checks before quieter moves."),
    # "undefended", not "loose pieces": the summary validator treats the phrase
    # "loose piece" as a hangs_piece claim, and this lesson rides along with
    # loses_material moments.
    "loses_material": ("Material losses", "Before moving, scan checks, captures, and undefended pieces."),
    "hangs_piece": ("Loose pieces", "After choosing a move, verify that every valuable piece is still defended."),
    "walks_into_check_sequence": ("Forcing sequences", "Calculate forcing checks and captures one move further."),
    "allows_pawn_break": ("Allowed pawn breaks", "Before playing slowly, check for central breaks such as ...d4 or ...e5."),
    "allows_passed_pawn": ("Passed pawns", "Stop dangerous passers before they become protected or advanced."),
    "worsens_king_safety": ("King safety", "Count checks and attackers before weakening the king position."),
    "worsens_mobility": ("Restricted pieces", "Prefer moves that keep your pieces active when the center may close."),
    "loses_open_file_or_rook_activity": ("Rook activity", "Contest open files before the opponent controls them."),
    "unclear_engine_preference": ("Subtle positional choices", "Compare candidate moves by activity and prevention, not evaluation alone."),
}

SEVERITY = {"allowed_mate": 5, "missed_mate": 5, "blunder": 4, "mistake": 3, "inaccuracy": 2, "ok": 1, "book_or_ok": 1}


# --------------------------------------------------------------------------- #
# Review modes                                                                 #
# --------------------------------------------------------------------------- #

MODE_PRESETS: dict[str, dict[str, int]] = {
    "fast": {"shallow_depth": 8, "deep_depth": 14, "max_critical_moments": 3, "multipv": 3, "max_analyzed_plies": 160},
    "balanced": {"shallow_depth": 10, "deep_depth": 18, "max_critical_moments": 5, "multipv": 5, "max_analyzed_plies": 240},
    "deep": {"shallow_depth": 12, "deep_depth": 20, "max_critical_moments": 7, "multipv": 5, "max_analyzed_plies": 320},
}


@dataclass(frozen=True)
class ReviewOptions:
    mode: str = "balanced"
    shallow_depth: int = 10
    deep_depth: int = 18
    max_critical_moments: int = 5
    multipv: int = 5
    max_analyzed_plies: int = 240
    max_engine_failures: int = 2

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def resolve_options(
    mode: str = "balanced",
    *,
    shallow_depth: Optional[int] = None,
    deep_depth: Optional[int] = None,
    max_critical_moments: Optional[int] = None,
    multipv: Optional[int] = None,
    max_analyzed_plies: Optional[int] = None,
    max_engine_failures: Optional[int] = None,
) -> ReviewOptions:
    """Mode preset first, then explicit options override individual fields."""
    if mode not in MODE_PRESETS:
        mode = "balanced"
    effective = dict(MODE_PRESETS[mode])
    overrides = {
        "shallow_depth": shallow_depth,
        "deep_depth": deep_depth,
        "max_critical_moments": max_critical_moments,
        "multipv": multipv,
        "max_analyzed_plies": max_analyzed_plies,
        "max_engine_failures": max_engine_failures,
    }
    for key, value in overrides.items():
        if value is not None:
            effective[key] = value
    return ReviewOptions(mode=mode, **effective)


@dataclass
class _Classifiable:
    eval_before: EvalScore
    eval_after: EvalScore
    eval_loss_cp: int


def _initial_pgn(pgn: str, initial_fen: str | None) -> str:
    if not initial_fen:
        return pgn
    chess.Board(initial_fen)
    if "[FEN " in pgn:
        return pgn
    return f'[SetUp "1"]\n[FEN "{initial_fen}"]\n' + pgn


# --------------------------------------------------------------------------- #
# Stage 1 — shallow scan                                                       #
# --------------------------------------------------------------------------- #


class ShallowEvaluator:
    """Per-review memo over ``analyse_fen`` with engine-call counters.

    A game's positions are sequential — ``fen_after`` of move *i* is exactly
    ``fen_before`` of move *i+1* (python-chess serialises both with the same
    counters) — so memoising by FEN evaluates N+1 unique positions for N plies
    instead of 2N. Depth and engine settings are fixed for the lifetime of one
    review, so the FEN alone is a sufficient key here; cross-review reuse is
    handled by the versioned SQLite cache in the endpoint.
    """

    def __init__(self, engine: EngineService, depth: int) -> None:
        self.engine = engine
        self.depth = depth
        self._memo: dict[str, Optional[EngineLine]] = {}
        self.engine_calls = 0
        self.cache_hits = 0

    def evaluate(self, fen: str) -> Optional[EngineLine]:
        if fen in self._memo:
            self.cache_hits += 1
            return self._memo[fen]
        analysis = self.engine.analyse_fen(fen, depth=self.depth, multipv=1)
        self.engine_calls += 1
        top = analysis.lines[0] if analysis.lines else None
        self._memo[fen] = top
        return top


def scan_game_shallow(
    parsed: ParsedGame,
    engine: EngineService,
    depth: int = 10,
    max_plies: int = 240,
    evaluator: Optional[ShallowEvaluator] = None,
) -> list[dict[str, Any]]:
    """One low-depth scan per unique position; no MultiPV or diagnosis.

    Scores from ``analyse_fen`` are side-to-move POV, i.e. the mover's POV when
    a position is used as "before" and the opponent's POV (negated) when the
    same position is reused as the previous move's "after".
    """
    classifier = MistakeClassifier()
    evaluator = evaluator or ShallowEvaluator(engine, depth)
    rows: list[dict[str, Any]] = []
    for pos in parsed.positions[:max_plies]:
        board_before = chess.Board(pos.fen_before)
        top = evaluator.evaluate(pos.fen_before)
        eval_before = EvalScore(top.score_cp, top.mate) if top else EvalScore(0, None)
        board_after = chess.Board(pos.fen_after)
        if board_after.is_checkmate():
            after_value = MATE_SCORE
            eval_after = EvalScore(None, 0)
        elif board_after.is_game_over():
            after_value = 0
            eval_after = EvalScore(0, None)
        else:
            reply = evaluator.evaluate(pos.fen_after)
            after_value = -_unified(reply.score_cp, reply.mate) if reply else 0
            eval_after = _to_eval(after_value)
        loss = max(0, _unified(eval_before.cp, eval_before.mate) - after_value)
        classification = classifier.classify(_Classifiable(eval_before, eval_after, loss))
        # Once already completely lost, ordinary cp noise is not another key
        # mistake. Mate swings remain critical and very large new losses survive.
        already_lost = eval_before.cp is not None and eval_before.cp <= -500
        if already_lost and eval_after.mate is None and loss < 300:
            classification = "book_or_ok"
        elif classification == "ok":
            classification = "book_or_ok" if pos.ply <= 12 else "good"
        move = chess.Move.from_uci(pos.uci)
        rows.append({
            "ply": pos.ply, "move_number": pos.move_number, "side": pos.side_to_move,
            "san": pos.san, "uci": pos.uci, "fen_before": pos.fen_before,
            "fen_after": pos.fen_after,
            "shallow_eval_before": asdict(_score(eval_before.cp, eval_before.mate, pos.side_to_move)),
            "shallow_eval_after": asdict(_score(eval_after.cp, eval_after.mate, pos.side_to_move)),
            "eval_loss_cp": loss, "classification": classification,
            "is_critical": False, "gives_check": board_before.gives_check(move),
            "is_checkmate": board_after.is_checkmate(),
        })
    return rows


def select_critical_moments(moves: list[dict[str, Any]], limit: int = 5) -> list[dict[str, Any]]:
    if not moves or limit <= 0:
        return []
    candidates = []
    for move in moves:
        loss = int(move["eval_loss_cp"])
        mate_swing = move["classification"] in {"allowed_mate", "missed_mate"}
        # Avoid book-ish noise unless it is a real blunder.
        if move["ply"] <= 12 and loss < 200 and not mate_swing:
            continue
        if loss >= 100 or mate_swing:
            reason = "mate_swing" if mate_swing else "large_eval_loss"
            candidates.append({**move, "selection_reason": reason})
    if not candidates:
        instructive = [move for move in moves if move["eval_loss_cp"] >= 50]
        if not instructive:
            biggest = max(moves, key=lambda move: move["eval_loss_cp"])
            instructive = [biggest] if biggest["eval_loss_cp"] > 0 else []
        candidates = [{**move, "selection_reason": "instructive_inaccuracy"} for move in instructive]
        limit = min(limit, 2)
    candidates.sort(key=lambda move: (SEVERITY.get(move["classification"], 0), move["eval_loss_cp"]), reverse=True)
    selected = candidates[:limit]
    ids = {move["ply"] for move in selected}
    for move in moves:
        move["is_critical"] = move["ply"] in ids
    return selected


# --------------------------------------------------------------------------- #
# Stage 2 — deep analysis                                                      #
# --------------------------------------------------------------------------- #

_LABEL_SUFFIX = {"blunder": "??", "allowed_mate": "??", "missed_mate": "??", "mistake": "?", "inaccuracy": "?!"}


def analyze_critical_moments(
    candidates: list[dict[str, Any]],
    engine: EngineService,
    depth: int = 18,
    multipv: int = 5,
    max_failures: int = 2,
    stats: Optional[dict[str, int]] = None,
) -> list[dict[str, Any]]:
    """Deep-analyse each candidate; a failed moment is skipped, not fatal.

    ``stats`` (if given) is populated with ``deep_calls``/``failures`` so the
    caller can mark the review partial. After ``max_failures`` consecutive-run
    failures the remaining candidates are skipped — the engine is likely down
    and each attempt is expensive.
    """
    # Deferred: narrator imports analysis.report, so a top-level import would cycle.
    from ..explanation.narrator import deterministic_explanation

    pipeline = AnalysisPipeline(engine)
    out = []
    failures = 0
    deep_calls = 0
    for candidate in candidates:
        if failures > max_failures:
            break
        try:
            deep_calls += 1
            report = pipeline.analyse_move(candidate["fen_before"], candidate["uci"], depth=depth, multipv=multipv)
        except Exception:
            failures += 1
            logger.exception("deep analysis failed for ply %s", candidate.get("ply"))
            continue
        data = report.to_dict()
        cause = data["validated_cause"]
        nature = "tactical" if cause["type"] in {"allows_mate", "misses_mate", "loses_material", "hangs_piece", "walks_into_check_sequence"} else "positional" if cause["type"] != "unclear_engine_preference" else "unclear"
        critical_id = f"critical_{candidate['move_number']}{candidate['side'][0]}"
        dots = "." if candidate["side"] == "white" else "..."
        label = f"{candidate['move_number']}{dots}{candidate['san']}{_LABEL_SUFFIX.get(report.classification, '')}"
        out.append({
            "id": critical_id, "ply": candidate["ply"], "move_number": candidate["move_number"],
            "side": candidate["side"], "move": candidate["san"], "uci": candidate["uci"],
            "move_label": label,
            "fen_before": candidate["fen_before"], "fen_after": candidate["fen_after"],
            "classification": report.classification, "eval_before": report.eval_before.raw,
            "eval_after": report.eval_after.raw, "eval_loss_cp": report.eval_loss_cp,
            "selected_cause": cause, "analysis_report": data,
            # Deterministic per-moment prose so the frontend coach panel can open
            # this moment instantly without re-running engine or LLM.
            "explanation": deterministic_explanation(report),
            "theme_tags": [cause["type"], nature], "selection_reason": candidate["selection_reason"],
        })
    if stats is not None:
        stats["deep_calls"] = deep_calls
        stats["failures"] = failures
    return out


def group_themes(moments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    grouped: dict[str, list[dict[str, Any]]] = {}
    for moment in moments:
        grouped.setdefault(moment["selected_cause"]["type"], []).append(moment)
    themes = []
    for cause_type, items in grouped.items():
        label, lesson = THEMES.get(cause_type, (cause_type.replace("_", " ").title(), "Review the concrete engine line before repeating this decision."))
        max_loss = max(item["eval_loss_cp"] for item in items)
        severity = "high" if max_loss >= 200 or any(item["classification"] in {"allowed_mate", "missed_mate"} for item in items) else "medium" if max_loss >= 100 else "low"
        confidence = sum(float(item["selected_cause"]["confidence"]) for item in items) / len(items)
        themes.append({
            "type": cause_type, "label": label, "count": len(items), "severity": severity,
            "moments": [item["id"] for item in items],
            "summary": f"This theme appeared in {len(items)} critical moment{'s' if len(items) != 1 else ''}.",
            "lesson": lesson, "confidence": round(confidence, 2),
        })
    themes.sort(key=lambda theme: (theme["count"], {"high": 3, "medium": 2, "low": 1}[theme["severity"]]), reverse=True)
    return themes


# --------------------------------------------------------------------------- #
# Whole review                                                                 #
# --------------------------------------------------------------------------- #


def build_game_review(
    pgn: str,
    engine: EngineService,
    *,
    initial_fen: str | None = None,
    mode: str = "balanced",
    shallow_depth: Optional[int] = None,
    deep_depth: Optional[int] = None,
    max_critical_moments: Optional[int] = None,
    multipv: Optional[int] = None,
    max_analyzed_plies: Optional[int] = None,
    max_engine_failures: Optional[int] = None,
) -> dict[str, Any]:
    options = resolve_options(
        mode,
        shallow_depth=shallow_depth,
        deep_depth=deep_depth,
        max_critical_moments=max_critical_moments,
        multipv=multipv,
        max_analyzed_plies=max_analyzed_plies,
        max_engine_failures=max_engine_failures,
    )
    timing: dict[str, int] = {}
    started = time.perf_counter()

    def _mark(stage: str, since: float) -> float:
        now = time.perf_counter()
        timing[stage] = round((now - since) * 1000)
        return now

    t = time.perf_counter()
    source = _initial_pgn(pgn, initial_fen)
    parsed = parse_pgn(source)
    t = _mark("parse", t)

    evaluator = ShallowEvaluator(engine, options.shallow_depth)
    moves = scan_game_shallow(
        parsed, engine, options.shallow_depth,
        max_plies=options.max_analyzed_plies, evaluator=evaluator,
    )
    t = _mark("shallow_scan", t)

    candidates = select_critical_moments(moves, options.max_critical_moments)
    t = _mark("critical_selection", t)

    deep_stats: dict[str, int] = {}
    critical = analyze_critical_moments(
        candidates, engine, options.deep_depth, options.multipv,
        max_failures=options.max_engine_failures, stats=deep_stats,
    )
    t = _mark("deep_analysis", t)

    themes = group_themes(critical)
    t = _mark("theme_grouping", t)

    # Optional knowledge: name the opening from the game's own moves and probe
    # the final position when it is small enough for exact tablebase truth.
    # Failures never break the review — knowledge is enrichment, not diagnosis.
    opening = None
    endgame = None
    try:
        opening = get_opening_provider().identify(parsed.moves_san)
        final_board = chess.Board(parsed.final_fen)
        if len(final_board.piece_map()) <= MAX_TABLEBASE_PIECES:
            endgame = get_tablebase_provider().probe(parsed.final_fen)
    except Exception:
        logger.exception("knowledge enrichment failed")
    _mark("knowledge", t)
    timing["total"] = round((time.perf_counter() - started) * 1000)

    capped = len(moves) < parsed.num_moves
    deep_failed = len(critical) < len(candidates)
    partial = capped or deep_failed
    partial_reason = None
    if deep_failed:
        partial_reason = "engine_error" if deep_stats.get("failures") else "deep_analysis_limit_reached"
    elif capped:
        partial_reason = "max_plies_reached"

    game_id = hashlib.sha256(source.encode()).hexdigest()[:16]
    return {
        "game_id": game_id, "pgn": pgn,
        "initial_fen": parsed.positions[0].fen_before, "result": parsed.result,
        "players": {"white": parsed.white, "black": parsed.black},
        "moves": moves, "critical_moments": critical, "themes": themes, "summary": None,
        "knowledge": {"opening": opening, "endgame": endgame},
        "metadata": {
            "knowledge_providers": knowledge_providers_status(),
            "mode": options.mode, "effective_options": options.to_dict(),
            "shallow_depth": options.shallow_depth, "deep_depth": options.deep_depth,
            "multipv": options.multipv, "engine": "stockfish",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "analysed_plies": len(moves), "completed_plies": len(moves),
            "total_plies": parsed.num_moves,
            "partial": partial, "partial_reason": partial_reason,
            "capped": capped, "cap_reason": "max_analyzed_plies" if capped else None,
            "deep_analyzed_moments": len(critical), "requested_moments": len(candidates),
            "timing_ms": timing,
            "engine_calls": {
                "shallow": evaluator.engine_calls,
                "deep": deep_stats.get("deep_calls", 0),
                "cache_hits": evaluator.cache_hits,
            },
            "pipeline_version": GAME_REVIEW_VERSION,
        },
    }
