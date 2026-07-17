from __future__ import annotations

import hashlib
import json
import logging
import re
import time
from typing import Any, Optional

from ..agent import AgentError, ToolLoopRunner
from ..analysis.report import AnalysisReport
from .telemetry import classify_llm_error, estimate_cost_usd, log_narration_event

logger = logging.getLogger("narration")

SYSTEM = """You are a chess coach talking to your student about a move from their game.
Everything you say must come from the JSON evidence provided — do not discover
or infer new chess causes. But you are a person, not a report: never mention
engines, evaluations, reports, JSON, "evidence", or "analysis". You just see it.

Voice: warm and direct, second person ("you", "your knight"). Vary sentence
shape from answer to answer — never follow a fixed template. Explain cause and
effect the way a coach at the board would: what the move overlooked, what the
opponent's idea is in words (name the key move or two, not a bare move list),
and what the better move actually fixes. Never count material in points — talk
in pieces ("you win a knight but lose your queen for it").

Hard rules:
- position_context.mover says WHO played engine_summary.played_move. "user"
  = your student played it ("you played g5..."). "opponent" = the person they
  were playing against played it — the student did NOT play this move. Then
  describe it as the opponent's mistake and frame the payoff as the student's
  chance ("your opponent's g5 walks into...", "you can strike with...").
  Never tell the student they played their opponent's move. The punishing
  sequence (material_tactic's forcing_start and payoff_move, key_line's
  replies) is executed by whoever punishes the mistake: the STUDENT ("you
  play Nxf6+") when mover is "opponent", the opponent when mover is "user".
  Attribute every move in the sequence to the correct side.
- engine_summary.played_move is the move being explained; engine_summary.
  best_move is what the MOVER should have played instead: introduce it as
  the better option, never as something that was played. When mover is
  "opponent", best_move is THEIR better defence ("they should have tried
  Re8") — it is not advice for the student and does nothing for the
  student's pieces.
- Never quote numbers of any kind: no evaluations, move counts, mobility
  figures, percentages, or points.
- Never claim mate or a material win unless validated_cause supports it.
- Never call anything forced unless the cause is mate or a check sequence.
- If confidence is low, say plainly that the difference is subtle.
- "stakes" is the verified before/after verdict in words ("a winning position
  became a losing one") — weave it naturally into your opening or closing
  sentence. Never restate it as numbers, and never write field names like
  "stakes" or headings in your answer.
- material_tactic.attacked_by names the pieces already aimed at the lost
  square (with the file/rank/diagonal when there is one) — paint the picture
  with those; never invent other geometry. attacker_count/defender_count give
  the raw arithmetic ("attacked twice, defended once").
- When material_tactic is present, use it: name the forcing move, the payoff
  move, and the piece ultimately lost — a temporary trade is never the gain.
  If mechanisms include "abandoned_defense", the played move itself stopped
  defending the lost piece (abandoned_by names the deserter) — that IS the
  mistake; say it plainly. The story ENDS at payoff_move: anything the line
  loses after that is the engine's best damage control, not something the
  player chooses — never describe later material as "then you lose" or
  "letting them take". If more_falls_after is true you may add, at most,
  that even the best defence doesn't hold everything.
  When best_move_prevention is present, say what the better move prevents.
  Stick to that main cause; do not pad with minor positional observations.
- Plain text only, 3-5 sentences, vocabulary suited to style.player_rating."""

FOLLOWUP_SYSTEM = """You are a chess coach narrating a structured, deterministic
chess follow-up report. Use only facts and candidate moves in the JSON. Never
diagnose the position yourself. If the report carries mover="opponent", the
analysed move was played by the student's OPPONENT — never say the student
played it; frame consequences as the student's opportunity. Do not claim mate, a material win, a forced line,
or a bad candidate unless the report explicitly supports that claim. If the
confidence is below 0.55, call the conclusion subtle or uncertain.
Knowledge evidence rules: tablebase evidence is exact; opening evidence is
contextual; opening principles are heuristic. Never claim a tablebase
win/draw/loss unless the tablebase evidence provides it — if it is missing, say
the answer is Stockfish-based rather than exact. Never name an opening or call
a move "book" unless the opening evidence provides it. Be concise."""

GAME_REVIEW_SYSTEM = """You narrate a deterministic Stockfish game-review report.
Use only the supplied critical moments and themes. Mention the biggest turning
point and at most three lessons. Never invent a move, tactic, theme, mate, or
material loss. Never name an opening or claim a tablebase result unless the
knowledge evidence provides it. If the report is sparse, say the game was
relatively clean. Be encouraging, direct, and under the requested word limit."""


# Process-wide narration cache: identical (template, mode, model, style) never
# pays for a second OpenAI call. FIFO-capped; injectable per narrator for tests.
_NARRATION_CACHE: dict[str, tuple[str, dict]] = {}
_NARRATION_CACHE_MAX = 512

NARRATION_MODES = {"template", "openai_polish", "openai_premium", "hybrid"}


def build_narrator(llm_budget: Optional[int] = None) -> "StructuredNarrator":
    """Settings-wired narrator: templates by default, OpenAI only if configured."""
    from ..config import get_settings

    settings = get_settings()
    mode = settings.narration_mode if settings.narration_mode in NARRATION_MODES else "template"
    provider = None
    if mode != "template" and settings.openai_api_key:
        from .openai_provider import OpenAINarrationProvider

        provider = OpenAINarrationProvider()
    return StructuredNarrator(None, provider=provider, mode=mode, llm_budget=llm_budget)


class StructuredNarrator:
    """LLM-as-voice boundary. It receives no FEN and has no chess tools.

    The deterministic templates are the default narration engine (mode
    ``template`` = zero LLM calls). OpenAI is an optional rewrite layer:
    ``openai_polish`` sends only the template text plus style constraints,
    ``openai_premium`` sends the slim structured evidence payload, ``hybrid``
    polishes moves/follow-ups and uses premium for game summaries. Any API
    error, budget stop, or validation failure returns the template. A legacy
    ``runner`` (tool-loop) is still honoured when passed directly.
    """

    def __init__(
        self,
        runner: Optional[ToolLoopRunner] = None,
        *,
        provider: Any = None,
        mode: str = "template",
        llm_budget: Optional[int] = None,
        cache: Optional[dict] = None,
    ) -> None:
        self.runner = runner
        self.provider = provider
        self.mode = mode if mode in NARRATION_MODES else "template"
        self.llm_budget = llm_budget
        self.llm_calls_used = 0
        self._cache = _NARRATION_CACHE if cache is None else cache
        self.last_narration = self._meta("template")
        # Per-narrator usage accounting (16C): aggregated by the game-review
        # endpoint into metadata.narration_usage.
        self.usage: dict[str, Any] = {
            "cache_hits": 0, "fallbacks": 0,
            "input_tokens": 0, "output_tokens": 0,
            "estimated_cost_usd": 0.0, "sources": {},
        }

    # -- narration metadata ------------------------------------------------ #

    @staticmethod
    def _meta(
        source: str,
        model: Optional[str] = None,
        cache_hit: bool = False,
        fallback_reason: Optional[str] = None,
        input_tokens: Optional[int] = None,
        output_tokens: Optional[int] = None,
    ) -> dict:
        return {
            "source": source, "model": model, "cache_hit": cache_hit,
            "fallback_reason": fallback_reason,
            "input_tokens": input_tokens, "output_tokens": output_tokens,
            "estimated_cost_usd": estimate_cost_usd(model, input_tokens, output_tokens),
        }

    def _record(self, meta: dict) -> dict:
        """Set last_narration and fold the outcome into per-narrator usage."""
        self.last_narration = meta
        source = meta.get("source") or "unknown"
        self.usage["sources"][source] = self.usage["sources"].get(source, 0) + 1
        if meta.get("cache_hit"):
            self.usage["cache_hits"] += 1
        else:
            # Cached results carry the original call's tokens/cost; only fresh
            # outcomes add to the bill.
            self.usage["input_tokens"] += meta.get("input_tokens") or 0
            self.usage["output_tokens"] += meta.get("output_tokens") or 0
            self.usage["estimated_cost_usd"] += meta.get("estimated_cost_usd") or 0.0
        if meta.get("fallback_reason"):
            self.usage["fallbacks"] += 1
        return meta

    def usage_summary(self) -> dict:
        return {
            "mode": self.mode,
            "llm_calls": self.llm_calls_used,
            "cache_hits": self.usage["cache_hits"],
            "fallbacks": self.usage["fallbacks"],
            "input_tokens": self.usage["input_tokens"],
            "output_tokens": self.usage["output_tokens"],
            "estimated_cost_usd": round(self.usage["estimated_cost_usd"], 8),
            "sources": dict(self.usage["sources"]),
        }

    def _disabled_reason(self) -> Optional[str]:
        """Why OpenAI was not attempted in a template outcome (16E/16F)."""
        if self.mode == "template":
            return None  # normal operation, not a fallback
        if self.provider is None or not self.provider.available:
            return "no_api_key"
        return None

    def _emit(
        self,
        request_type: str,
        report_type: Optional[str],
        confidence: Any,
        cause_type: Optional[str],
        started: float,
    ) -> None:
        log_narration_event(
            request_type=request_type, mode=self.mode, meta=self.last_narration,
            report_type=report_type, confidence=confidence, cause_type=cause_type,
            duration_ms=round((time.perf_counter() - started) * 1000),
        )

    def can_call_llm(self) -> bool:
        if self.mode == "template" or self.provider is None or not self.provider.available:
            return False
        return self.llm_budget is None or self.llm_calls_used < self.llm_budget

    def _openai_active(self) -> bool:
        return self.mode != "template" and self.provider is not None and self.provider.available

    def _openai_narrate(
        self,
        template: str,
        validator,
        kind: str = "move",
        premium_builder=None,
        style: str = "friendly chess coach",
        max_words: int = 80,
    ) -> str:
        if self.llm_budget is not None and self.llm_calls_used >= self.llm_budget:
            self._record(self._meta("template", fallback_reason="budget_exceeded"))
            return template
        use_premium = premium_builder is not None and (
            self.mode == "openai_premium" or (self.mode == "hybrid" and kind == "summary")
        )
        system = payload = None
        if use_premium:
            system, payload = premium_builder()
        model = self.provider.premium_model if use_premium else self.provider.polish_model
        key = hashlib.sha256(
            "|".join([kind, self.mode, model, style, str(max_words), template, payload or ""]).encode()
        ).hexdigest()
        cached = self._cache.get(key)
        if cached is not None:
            text, meta = cached
            self._record({**meta, "cache_hit": True})
            return text
        self.llm_calls_used += 1
        try:
            if use_premium:
                text, usage = self.provider.premium(system, payload)
            else:
                text, usage = self.provider.polish(template, style=style, max_words=max_words)
        except Exception as exc:
            logger.warning("openai narration failed; using template", exc_info=True)
            self._record(self._meta("openai_fallback", model=model, fallback_reason=classify_llm_error(exc)))
            return template
        if not text or not validator(text):
            self._record(self._meta(
                "openai_fallback", model=usage.get("model", model),
                fallback_reason="validation_failed",
                input_tokens=usage.get("input_tokens"), output_tokens=usage.get("output_tokens"),
            ))
            return template
        meta = self._meta(
            "openai_polished", model=usage.get("model", model),
            input_tokens=usage.get("input_tokens"), output_tokens=usage.get("output_tokens"),
        )
        if len(self._cache) >= _NARRATION_CACHE_MAX:
            self._cache.pop(next(iter(self._cache)))
        self._cache[key] = (text, meta)
        self._record(meta)
        return text

    def polish_text(
        self,
        template: str,
        validator,
        max_words: int = 80,
        request_type: str = "critical_moment_card",
    ) -> str:
        """Polish one already-deterministic text (e.g. a critical-moment card)."""
        started = time.perf_counter()
        if not self._openai_active():
            self._record(self._meta("template", fallback_reason=self._disabled_reason()))
        else:
            template = self._openai_narrate(template, validator, kind="move", max_words=max_words)
        self._emit(request_type, "game_review_report", None, None, started)
        return template

    # -- narration entry points --------------------------------------------- #

    def explain(self, report: AnalysisReport, rating: int = 1200) -> str:
        started = time.perf_counter()
        template = deterministic_explanation(report)
        text = template
        if (
            report.validated_cause.type == "allows_fork"
            or (
                report.validated_cause.type == "loses_material"
                and report.material_tactic
                and report.material_tactic.get("lost_piece_on_square_at_start") is False
            )
        ):
            self._record(self._meta("template", fallback_reason=self._disabled_reason()))
        elif self._openai_active():
            # Opponent-move explanations juggle two parties ("their Qe7",
            # "you play Rxd7", "their better try was Re8") and small models
            # reliably flip an attribution when writing from raw evidence.
            # For those, polish the already-correct deterministic draft
            # (reword-only) instead of composing from the payload.
            text = self._openai_narrate(
                template, lambda candidate: validate_response(candidate, report), kind="move",
                max_words=130,
                premium_builder=None if report.mover == "opponent" else (
                    lambda: (SYSTEM, json.dumps(report.narrator_payload(rating), sort_keys=True))
                ),
            )
        elif self.runner is None:
            self._record(self._meta("template", fallback_reason=self._disabled_reason()))
        else:
            try:
                candidate = self.runner.narrate(
                    SYSTEM, json.dumps(report.narrator_payload(rating), sort_keys=True)
                )
            except AgentError:
                candidate = None
                self._record(self._meta("template", fallback_reason="runner_error"))
            if candidate is not None:
                ok = validate_response(candidate, report)
                self._record(self._meta(
                    "legacy_runner" if ok else "template",
                    fallback_reason=None if ok else "validation_failed",
                ))
                text = candidate if ok else template
        self._emit("move_explanation", "analysis_report", report.confidence, report.validated_cause.type, started)
        return text

    def followup(self, report: dict, level: str = "intermediate", max_words: int = 150) -> str:
        started = time.perf_counter()
        template = deterministic_followup(report)
        text = template
        if self._openai_active():
            text = self._openai_narrate(
                template, lambda candidate: validate_followup_response(candidate, report), kind="followup",
                style=f"friendly chess coach, {level} level", max_words=min(max_words, 120),
                premium_builder=lambda: (
                    FOLLOWUP_SYSTEM,
                    json.dumps({"report": report, "style": {"level": level, "max_words": max_words}}, sort_keys=True),
                ),
            )
        elif self.runner is None:
            self._record(self._meta("template", fallback_reason=self._disabled_reason()))
        else:
            try:
                candidate = self.runner.narrate(
                    FOLLOWUP_SYSTEM,
                    json.dumps({"report": report, "style": {"level": level, "max_words": max_words}}, sort_keys=True),
                )
            except AgentError:
                candidate = None
                self._record(self._meta("template", fallback_reason="runner_error"))
            if candidate is not None:
                ok = validate_followup_response(candidate, report)
                self._record(self._meta(
                    "legacy_runner" if ok else "template",
                    fallback_reason=None if ok else "validation_failed",
                ))
                text = candidate if ok else template
        self._emit(
            "followup", "question_report",
            report.get("confidence"), _selected_cause(report).get("type"), started,
        )
        return text

    def _game_review_payload(self, report: dict, level: str, max_words: int) -> dict:
        knowledge = report.get("knowledge") or {}
        opening = knowledge.get("opening") or {}
        endgame = knowledge.get("endgame") or {}
        return {
            "result": report.get("result"),
            "critical_moments": [
                {"move_number": m.get("move_number"), "side": m.get("side"), "move": m.get("move"),
                 "classification": m.get("classification"), "cause": m.get("selected_cause", {}).get("type"),
                 "summary": m.get("selected_cause", {}).get("summary")}
                for m in report.get("critical_moments", [])
            ],
            "themes": report.get("themes", []),
            "knowledge": {
                "opening": {k: opening.get(k) for k in ("name", "eco", "matched_ply", "summary")} if opening.get("available") else None,
                "endgame": {k: endgame.get(k) for k in ("result", "summary")} if endgame.get("available") else None,
            },
            "style": {"level": level, "max_words": max_words},
        }

    def game_review(self, report: dict, level: str = "intermediate", max_words: int = 220) -> str:
        started = time.perf_counter()
        template = deterministic_game_summary(report)
        text = template
        if self._openai_active():
            text = self._openai_narrate(
                template, lambda candidate: validate_game_summary(candidate, report), kind="summary",
                style=f"friendly chess coach, {level} level", max_words=max_words,
                premium_builder=lambda: (
                    GAME_REVIEW_SYSTEM,
                    json.dumps(self._game_review_payload(report, level, max_words), sort_keys=True),
                ),
            )
        elif self.runner is None:
            self._record(self._meta("template", fallback_reason=self._disabled_reason()))
        else:
            payload = self._game_review_payload(report, level, max_words)
            # One regeneration on a validation failure, then the deterministic
            # fallback — never ship an unvalidated summary.
            text = None
            for _ in range(2):
                try:
                    candidate = self.runner.narrate(GAME_REVIEW_SYSTEM, json.dumps(payload, sort_keys=True))
                except AgentError:
                    self._record(self._meta("template", fallback_reason="runner_error"))
                    break
                if validate_game_summary(candidate, report):
                    self._record(self._meta("legacy_runner"))
                    text = candidate
                    break
            else:
                self._record(self._meta("template", fallback_reason="validation_failed"))
            text = text if text is not None else template
        self._emit("game_review_summary", "game_review_report", None, None, started)
        return text


def deterministic_explanation(report: AnalysisReport) -> str:
    cause = report.validated_cause
    if cause.type == "loses_material" and report.material_tactic and report.confidence != "low":
        return _material_tactic_explanation(report)
    if cause.type == "allows_fork" and report.confidence != "low":
        return _fork_explanation(report)
    if cause.type == "walks_into_check_sequence" and report.confidence != "low":
        return _check_sequence_explanation(report)
    move_ref = (
        f"Your opponent's {report.played_move}" if report.mover == "opponent" else report.played_move
    )
    opening = (
        "This looks like a subtle long-term preference rather than a concrete tactic."
        if report.confidence == "low"
        else f"{move_ref} is a {report.classification}: {cause.summary}"
    )
    parts = [opening]
    if cause.evidence:
        parts.append(cause.evidence[0])
    if report.best_move and report.best_move != report.played_move:
        if cause.type == "worsens_mobility":
            parts.append(f"{report.best_move} was better because it keeps the pieces more active and less restricted.")
        elif cause.type == "allows_pawn_break":
            parts.append(f"{report.best_move} was better because it prevents or challenges that central break.")
        else:
            parts.append(f"{report.best_move} was better because it avoids that problem.")
    # No notation dump: the cause and evidence sentences carry the explanation;
    # the raw line lives in the structured report for the UI's debug view.
    story = report.eval_story()
    if story:
        parts.append(f"The bottom line: {story}.")
    return " ".join(parts)


def _fork_explanation(report: AnalysisReport) -> str:
    opponent_moved = report.mover == "opponent"
    move_ref = (
        f"Your opponent's {report.played_move}"
        if opponent_moved
        else report.played_move
    )
    parts = [f"{move_ref} is a {report.classification} because it allows a fork."]
    if report.validated_cause.evidence:
        parts.append(report.validated_cause.evidence[0])
    if report.best_move and report.best_move != report.played_move:
        if opponent_moved:
            parts.append(
                f"{report.best_move} was their better try because it stops that fork before it appears."
            )
        else:
            parts.append(
                f"{report.best_move} was better because it stops that fork before it appears."
            )
    story = report.eval_story()
    if story:
        parts.append(f"The bottom line: {story}.")
    return " ".join(parts)


def _check_sequence_explanation(report: AnalysisReport) -> str:
    """Beginner-facing prose for positions where checks seize the move order."""
    opponent_moved = report.mover == "opponent"
    punisher = "you" if opponent_moved else ("White" if report.side == "black" else "Black")
    victim = "their" if opponent_moved else "your"
    move_ref = (
        f"Your opponent's {report.played_move}"
        if opponent_moved
        else report.played_move
    )
    checks = [
        san for san in report.played_refutation[:6]
        if "+" in san or "#" in san
    ]
    first_check = checks[0] if checks else (report.played_refutation[0] if report.played_refutation else None)

    parts = [
        f"{move_ref} is a {report.classification} because it gives {punisher} the next forcing check."
    ]
    if first_check:
        if opponent_moved:
            parts.append(
                f"The move to notice is {first_check}: it makes their king answer first, "
                "so their own threats have to wait."
            )
        else:
            parts.append(
                f"The move to notice is {first_check}: it makes {victim} king answer first, "
                "so your own threats have to wait."
            )
    if report.best_move and report.best_move != report.played_move:
        if opponent_moved:
            parts.append(
                f"{report.best_move} was their better try because it steps out of that check idea before starting side play."
            )
        else:
            parts.append(
                f"{report.best_move} was better because it steps out of that check idea before starting side play."
            )
    story = report.eval_story()
    if story:
        parts.append(f"The bottom line: {story}.")
    return " ".join(parts)


# How each provable prevention type reads as a "because …" clause.
_PREVENTION_CLAUSES = {
    "defends_lost_piece": "it keeps the {piece} on {square} protected",
    "moves_vulnerable_piece": "it moves the {piece} off {square} before it can be won",
    "prevents_forcing_start": "it stops {forcing_start} from working",
    "avoids_forcing_sequence": "it avoids the forcing sequence",
}

_LOOSENESS_MECHANISMS = {
    "deflection", "overloaded_defender", "removes_defender",
    "undefended_piece", "loose_piece",
}


def _material_tactic_explanation(report: AnalysisReport) -> str:
    """Causal material-loss prose from the stable-swing tactic evidence.

    Names the piece that is ultimately lost, the forcing move, the payoff
    capture (never a temporary trade), and — when provable — what the best
    move defends or prevents.
    """
    tactic = report.material_tactic or {}
    opponent_moved = report.mover == "opponent"
    # Who profits from the tactic: the student's opponent (colour name) when
    # the student blundered, the student themselves ("you") when the OPPONENT
    # blundered — that flip is the whole perspective fix.
    winner = "you" if opponent_moved else ("White" if report.side == "black" else "Black")
    victim = "their" if opponent_moved else "your"
    piece_ref = f"{tactic['lost_piece']} on {tactic['lost_square']}"
    trade = tactic.get("temporary_trade_sequence") or []
    mechanisms = set(tactic.get("mechanisms") or [])
    opener = (
        f"Your opponent's {report.played_move} is a {report.classification}"
        if opponent_moved
        else f"{report.played_move} is a {report.classification}"
    )

    parts: list[str] = []
    if tactic.get("lost_piece_on_square_at_start") is False and tactic.get("arrival_move"):
        pre_arrival = (
            trade[:-1]
            if trade and trade[-1] == tactic.get("arrival_move")
            else trade
        )
        line = " ".join(pre_arrival) if pre_arrival else tactic["forcing_start"]
        if opponent_moved:
            parts.append(
                f"{opener} because you get a forcing line where their "
                f"{tactic['lost_piece']} gets dragged onto {tactic['lost_square']}."
            )
            parts.append(
                f"It is not on {tactic['lost_square']} at the start. "
                f"After {line}, {tactic['arrival_move']} puts it there, "
                f"then {tactic['payoff_move']} recaptures it."
            )
        else:
            parts.append(
                f"{opener} because {winner} gets a forcing line where your "
                f"{tactic['lost_piece']} gets dragged onto {tactic['lost_square']}."
            )
            parts.append(
                f"It is not on {tactic['lost_square']} at the start. "
                f"After {line}, {tactic['arrival_move']} puts it there, "
                f"then {winner} can play {tactic['payoff_move']} to recapture it."
            )
    elif trade:
        exposure = "loose" if mechanisms & _LOOSENESS_MECHANISMS else "vulnerable"
        if opponent_moved:
            parts.append(f"{opener} because it leaves their {piece_ref} {exposure} to a forcing sequence.")
            parts.append(
                f"After {' '.join(trade)}, you can play {tactic['payoff_move']} "
                f"and win the {tactic['lost_piece']}."
            )
        else:
            parts.append(
                f"{opener} because {winner} has a "
                f"forcing sequence that leaves your {piece_ref} {exposure}."
            )
            parts.append(
                f"After {' '.join(trade)}, {winner} can play {tactic['payoff_move']} "
                f"and win the {tactic['lost_piece']}."
            )
    elif tactic.get("played_capture") and tactic["played_capture"] != tactic["lost_piece"]:
        # The move itself grabbed something, but a bigger piece falls: say it
        # as a bad trade, never as abstract material arithmetic.
        if opponent_moved:
            parts.append(
                f"{opener} because the trade backfires: they win a {tactic['played_capture']}, "
                f"but you can take their {tactic['lost_piece']} with {tactic['payoff_move']}."
            )
        else:
            parts.append(
                f"{opener} because the trade backfires: "
                f"you win a {tactic['played_capture']}, but {winner} takes your "
                f"{tactic['lost_piece']} with {tactic['payoff_move']}."
            )
        if "undefended_piece" in mechanisms:
            parts.append(
                f"The {piece_ref} has no defender, so there is no recapture."
            )
    elif tactic["forcing_start"] != tactic["payoff_move"]:
        parts.append(f"{opener}: it loses {tactic['net_material_gain']} to a forcing sequence.")
        parts.append(
            f"The key move is {tactic['forcing_start']}; the payoff is "
            f"{tactic['payoff_move']}, when {winner} win{'' if opponent_moved else 's'} the {piece_ref}."
        )
    else:
        # A straight grab: name the hanging piece, not the net arithmetic.
        parts.append(f"{opener} because it leaves {victim} {piece_ref} hanging.")
        attackers = tactic.get("attacked_by") or []
        if attackers:
            att = attackers[0]
            att_owner = "your" if opponent_moved else ("White's" if report.side == "black" else "Black's")
            line = f" {att['line']}" if att.get("line") else ""
            parts.append(f"{att_owner.capitalize()} {att['piece']} on {att['square']} is pointing straight at it{line}.")
        parts.append(
            f"You can simply take it with {tactic['payoff_move']}."
            if opponent_moved
            else f"{winner} simply takes it with {tactic['payoff_move']}."
        )
        if tactic.get("abandoned_by") and "abandoned_defense" in mechanisms:
            parts.append(
                f"Until {report.played_move}, {victim} {tactic['abandoned_by']} was defending it — "
                f"the move walked away from that job."
            )
        elif "undefended_piece" in mechanisms:
            parts.append("Nothing defends it, so there is no recapture.")

    if report.best_move and report.best_move != report.played_move:
        prevention = report.best_move_prevention or {}
        clause = _PREVENTION_CLAUSES.get(prevention.get("type"), "it avoids that sequence")
        clause = clause.format(
            piece=tactic["lost_piece"], square=tactic["lost_square"],
            forcing_start=tactic["forcing_start"],
        )
        if opponent_moved:
            clause = clause.replace("it keeps the", "it would have kept their").replace(
                "it moves the", "it would have moved their"
            )
            parts.append(f"{victim.capitalize()} better try was {report.best_move} — {clause}.")
        else:
            parts.append(f"{report.best_move} was better because {clause}.")

    story = report.eval_story()
    if story:
        parts.append(f"The bottom line: {story}.")

    return " ".join(parts)


def validate_response(text: str, report: AnalysisReport) -> bool:
    lower = text.lower()
    cause = report.validated_cause.type
    mate_ok = "mate" in cause
    material_ok = cause in {"loses_material", "hangs_piece"}
    if re.search(r"\bmate(?:d|s)?\b", lower) and not mate_ok:
        return False
    if re.search(r"\bwins? (?:a |the )?(?:queen|rook|bishop|knight|piece)\b", lower) and not material_ok:
        return False
    if "forced" in lower and not (mate_ok or cause == "walks_into_check_sequence"):
        return False
    if report.confidence == "low" and not any(w in lower for w in ("subtle", "uncertain", "appears", "looks")):
        return False
    return True


def _selected_cause(report: dict) -> dict:
    return (
        report.get("selected_cause")
        or report.get("validated_cause")
        or report.get("best_move_purpose")
        or (report.get("analysis_report") or {}).get("validated_cause")
        or {}
    )


def _knowledge(report: dict) -> dict:
    knowledge = report.get("knowledge")
    if not isinstance(knowledge, dict):
        knowledge = (report.get("analysis_report") or {}).get("knowledge")
    return knowledge if isinstance(knowledge, dict) else {}


# Family names an LLM might drop in without evidence. A claim passes only if
# the provider-supplied opening name contains the claimed family.
_OPENING_NAME_MARKERS = (
    "sicilian", "petrov", "petroff", "ruy lopez", "berlin defense", "caro-kann",
    "french defense", "french defence", "italian game", "giuoco piano", "scotch",
    "vienna game", "king's gambit", "four knights", "najdorf", "scandinavian",
    "alekhine", "pirc", "modern defense", "queen's gambit", "slav", "nimzo-indian",
    "king's indian", "grunfeld", "grünfeld", "catalan", "london system",
    "dutch defense", "english opening", "reti", "réti", "philidor",
)

# A tablebase *result* claim (mentioning access/absence is fine).
_TABLEBASE_CLAIM = re.compile(
    r"\btablebase (?:says|shows|confirms|result|draw|win|loss)\b"
    r"|\btheoretical(?:ly)? (?:a )?(?:draw|drawn|winning|won|lost|losing)\b"
)


def _invents_opening_name(lower: str, opening: dict) -> bool:
    allowed = str(opening.get("name", "")).lower() if opening.get("available") else ""
    return any(
        marker not in allowed and re.search(rf"\b{re.escape(marker)}\b", lower)
        for marker in _OPENING_NAME_MARKERS
    )


def validate_followup_response(text: str, report: dict) -> bool:
    lower = text.lower()
    cause = _selected_cause(report)
    kind = str(cause.get("type", ""))
    knowledge = _knowledge(report)
    tablebase = knowledge.get("tablebase") or {}
    tablebase_ok = tablebase.get("available") is True or report.get("exact") is True
    opening = knowledge.get("opening") or {}
    mate_ok = "mate" in kind or (tablebase_ok and tablebase.get("result") in {"win", "loss"})
    material_ok = kind in {"loses_material", "hangs_piece", "material_loss"}
    forcing_ok = mate_ok or kind == "walks_into_check_sequence" or report.get("has_tactical_refutation") is True
    if re.search(r"\bmate(?:d|s)?\b", lower) and not mate_ok:
        return False
    if re.search(r"\bwins? (?:a |the )?(?:queen|rook|bishop|knight|piece)\b", lower) and not material_ok:
        return False
    if "forced" in lower and not forcing_ok:
        return False
    # Knowledge guards: exact-result and book/opening-name claims need evidence.
    if _TABLEBASE_CLAIM.search(lower) and not tablebase_ok:
        return False
    if re.search(r"\b(?:is|was|still) (?:a )?book\b|\bbook (?:move|line|theory)\b", lower) and not opening.get("available"):
        return False
    if _invents_opening_name(lower, opening):
        return False
    if report.get("classification") in {"good", "playable"} and re.search(r"\b(?:bad|mistake|blunder|refuted)\b", lower):
        return False
    raw_confidence = report.get("confidence", cause.get("confidence", .35))
    if isinstance(raw_confidence, str):
        # Full AnalysisReport dicts carry the label, not a float.
        raw_confidence = {"low": .35, "medium": .65, "high": .9}.get(raw_confidence, .35)
    confidence = float(raw_confidence or .35)
    if confidence < .55 and not any(word in lower for word in ("subtle", "uncertain", "appears", "looks")):
        return False
    return True


def deterministic_followup(report: dict) -> str:
    kind = report.get("question_type")
    if kind == "why_not_candidate":
        move, quality = report.get("candidate_move"), report.get("classification")
        if quality in {"good", "playable"}:
            best = report.get("best_move")
            return f"{move} is {quality}; there is no concrete refutation. Stockfish slightly prefers {best}." if best and best != move else f"{move} is a good move."
        cause = report.get("selected_cause", {})
        first_reply = (report.get("refutation") or [None])[0]
        return f"{move} is a {quality}. {cause.get('summary', 'The opponent has a stronger reply.')}{f' It runs into {first_reply}.' if first_reply else ''}"
    if kind == "why_best_move":
        purpose = report.get("best_move_purpose", {})
        qualifier = "The reason is subtle: " if report.get("confidence", 0) < .55 else ""
        return f"{report.get('best_move')} is best. {qualifier}{purpose.get('summary', 'It keeps the strongest continuation.')}"
    if kind == "opponent_threat":
        threat = report.get("main_threat", {})
        return f"The main threat is {threat.get('move')}: {threat.get('summary')}"
    if kind == "plan_request":
        plans = report.get("plans", [])
        if not plans:
            return "The plan is subtle and no single concrete idea stands out."
        plan = plans[0]
        return f"Your main plan is to {plan.get('theme', 'improve the position').replace('_', ' ')}. {plan.get('summary')} Candidate moves: {', '.join(plan.get('candidate_moves', []))}."
    if kind in {"evidence_request", "line_explanation"}:
        line = " ".join(report.get("key_line", []))
        return f"Key line: {line}. The turning point is: {report.get('turning_point')}"
    if kind == "simpler_explanation":
        line = " ".join(report.get("short_line", []))
        better = report.get("better_move")
        return f"{report.get('main_reason')} The better move was {better}.{f' A short line is {line}.' if line else ''}"
    if kind == "tactical_or_positional":
        cause = report.get("selected_cause", {})
        return f"This is mainly {report.get('nature')}. {cause.get('summary', '')}".strip()
    if kind in {"tablebase_status", "why_tablebase_draw"}:
        if report.get("exact"):
            result = report.get("result")
            text = {
                "draw": "This position is theoretically drawn with best play.",
                "win": "This position is theoretically winning for the side to move with best play.",
                "loss": "This position is theoretically lost for the side to move with best play.",
            }.get(result, "The tablebase result for this position is known.")
            moves = [m.get("san") for m in report.get("best_moves", []) if m.get("san")][:3]
            if moves:
                keeps = "hold the draw" if result == "draw" else "keep the theoretical result"
                text += f" Tablebase moves like {', '.join(moves)} {keeps}."
            return text
        verdict = report.get("verdict", "unclear")
        return (
            "I don't have tablebase access for this position, so this is Stockfish-based "
            f"rather than exact. Stockfish assesses the side to move as {verdict}."
        )
    if kind == "endgame_plan":
        if report.get("exact"):
            result = report.get("result")
            moves = [m.get("san") for m in report.get("best_moves", []) if m.get("san")][:3]
            text = f"With best play this endgame is a tablebase {result} for the side to move."
            if moves:
                text += f" The exact moves that keep it are {', '.join(moves)}."
            return text
        plans = report.get("plans", [])
        prefix = "I don't have tablebase access here, so this plan is Stockfish-based rather than exact. "
        if not plans:
            return prefix + "No single concrete idea stands out."
        plan = plans[0]
        return prefix + f"The main plan is to {plan.get('theme', 'improve the position').replace('_', ' ')}. {plan.get('summary', '')} Candidate moves: {', '.join(plan.get('candidate_moves', []))}."
    if kind == "opening_question":
        knowledge = report.get("knowledge") or {}
        opening = knowledge.get("opening") or {}
        principles = knowledge.get("opening_principles") or {}
        if opening.get("available"):
            eco = f" ({opening['eco']})" if opening.get("eco") else ""
            text = f"This is the {opening.get('name')}{eco}."
            status = opening.get("status")
            if status == "book_move":
                text += " The move is still known opening theory."
            elif status == "early_deviation":
                text += f" The game left the known line after {opening.get('last_book_move')} — an early deviation."
            elif opening.get("summary"):
                text += f" {opening['summary']}"
            context = report.get("engine_context") or {}
            if context.get("classification") in {"inaccuracy", "mistake", "blunder"} and context.get("cause_summary"):
                text += f" The concrete issue is not just theory: {context['cause_summary']}"
            return text
        # Principles are heuristic (confidence < .55), so the template must hedge
        # ("appears") or it fails its own low-confidence validation gate.
        flags = list(principles.get("principle_flags") or [])
        if flags:
            return f"I do not have a reliable opening name for this line, but the practical issue appears to be: {flags[0]}."
        return "I do not have a reliable opening name for this line, and no clear opening-principle issue appears."
    if kind == "why_move_bad":
        cause = report.get("validated_cause", {})
        return f"{report.get('played_move')} was {report.get('classification')}: {cause.get('summary')}"
    return "The evidence does not support a more specific answer."


# Numbered move claims like "18.h3", "18...d4" or "18. Qxf7+". Bare decimals
# ("+0.30") never match because SAN needs a piece letter, file, or castle.
_MOVE_CLAIM = re.compile(
    r"\b(\d+)\s*\.(?:\s*\.\.)?\s*((?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?|O-O(?:-O)?)[+#]?)"
)


def validate_game_summary(text: str, report: dict) -> bool:
    lower = text.lower()
    moments = report.get("critical_moments", [])
    causes = {m.get("selected_cause", {}).get("type") for m in moments}
    knowledge = report.get("knowledge") or {}
    opening = knowledge.get("opening") or {}
    endgame = knowledge.get("endgame") or {}
    mate_ok = any("mate" in str(cause) for cause in causes)
    material_ok = bool(causes & {"loses_material", "hangs_piece"})
    if _TABLEBASE_CLAIM.search(lower) and not endgame.get("available"):
        return False
    if _invents_opening_name(lower, opening):
        return False
    if "mate" in lower and not mate_ok:
        return False
    if re.search(r"\b(?:lost|lose|loses|won|wins) (?:a |the )?queen\b", lower) and not material_ok:
        return False
    # Every numbered move the summary names must be an actual critical moment.
    known_moves = {(str(m.get("move_number")), str(m.get("move", "")).rstrip("+#")) for m in moments}
    for number, san in _MOVE_CLAIM.findall(text):
        if (number, san.rstrip("+#")) not in known_moves:
            return False
    # "This move lost the game" needs a genuinely decisive swing in the report.
    decisive = any(
        int(m.get("eval_loss_cp") or 0) >= 300
        or m.get("classification") in {"allowed_mate", "missed_mate"}
        for m in moments
    )
    if re.search(r"\b(?:lost|threw away|gave away) the game\b", lower) and not decisive:
        return False
    claims = {
        "pawn break": "allows_pawn_break", "passed pawn": "allows_passed_pawn",
        "king safety": "worsens_king_safety", "loose piece": "hangs_piece",
        "rook activity": "loses_open_file_or_rook_activity",
    }
    return all(phrase not in lower or cause in causes for phrase, cause in claims.items())


def deterministic_game_summary(report: dict) -> str:
    moments = report.get("critical_moments", [])
    themes = report.get("themes", [])
    knowledge = report.get("knowledge") or {}
    opening = knowledge.get("opening") or {}
    endgame = knowledge.get("endgame") or {}
    parts = []
    if opening.get("available") and opening.get("name"):
        parts.append(f"The game began as a {opening['name']}.")
    if not moments:
        parts.append("This was a relatively clean game: the shallow scan found no meaningful evaluation swings to deep-analyze.")
        if endgame.get("available") and endgame.get("result"):
            parts.append(f"The final position is a tablebase {endgame['result']} for the side to move.")
        return " ".join(parts)
    biggest = max(moments, key=lambda moment: moment.get("eval_loss_cp", 0))
    cause = biggest.get("selected_cause", {})
    side_marker = "." if biggest.get("side") == "white" else "..."
    parts.append(f"The biggest turning point was {biggest.get('move_number')}{side_marker}{biggest.get('move')}: {cause.get('summary', 'the evaluation changed sharply.')}")
    if themes:
        primary = themes[0]
        parts.append(f"The main theme was {primary.get('label', '').lower()}. {primary.get('lesson', '')}")
    if len(themes) > 1:
        parts.append(f"A second lesson was {themes[1].get('label', '').lower()}: {themes[1].get('lesson', '')}")
    if endgame.get("available") and endgame.get("result"):
        parts.append(f"The final position is a tablebase {endgame['result']} for the side to move.")
    return " ".join(parts)
