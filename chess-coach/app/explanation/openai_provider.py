"""OpenAI narration provider — rewrite/polish only, never the chess brain.

The polish payload is deliberately tiny: the deterministic template text plus
style constraints. No FEN, no PGN, no AnalysisReport reaches OpenAI in polish
mode; only ``openai_premium`` sends the structured evidence payload (the same
slim contract the narrator already exposes to LLMs). The ``openai`` import is
lazy and the client is injectable, so the app runs without the package or key.
"""

from __future__ import annotations

import json
import logging
from typing import Any, Optional

from ..config import get_settings

logger = logging.getLogger("narration")

POLISH_SYSTEM = (
    "You are a warm, direct chess coach. Rewrite the draft explanation fully "
    "in your own voice: vary the sentence shapes, make it flow like a coach "
    "talking at the board, and bring out the cause-and-effect the draft "
    "already states. Never mention engines, analysis, or reports.\n"
    "HARD RULES: every chess fact stays exactly as drafted — the same moves, "
    "squares and pieces, and the SAME side doing each action ('you' stays you, "
    "'they/their' stays them; never swap who plays or loses what). Add no new "
    "moves, threats or evaluations. If the draft hedges, stay hedged. Plain "
    "text, under the requested word limit."
)

FORBIDDEN_CLAIMS = [
    "Do not claim mate unless template says mate.",
    "Do not claim material loss unless template says material loss.",
    "Do not add opening names or tablebase claims.",
]


class OpenAINarrationProvider:
    """Thin completion wrapper with usage accounting. Raises on API failure —
    the narrator catches and falls back to the template."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        polish_model: Optional[str] = None,
        premium_model: Optional[str] = None,
        max_output_tokens: Optional[int] = None,
        client: Any = None,
    ) -> None:
        settings = get_settings()
        self.api_key = settings.openai_api_key if api_key is None else api_key
        self.polish_model = polish_model or settings.openai_polish_model
        self.premium_model = premium_model or settings.openai_premium_model
        self.max_output_tokens = max_output_tokens or settings.llm_max_output_tokens
        self._client = client
        self.calls = 0

    @property
    def available(self) -> bool:
        return self._client is not None or bool(self.api_key)

    def _get_client(self) -> Any:
        if self._client is None:
            from openai import OpenAI  # lazy: package optional at runtime

            self._client = OpenAI(api_key=self.api_key)
        return self._client

    def _complete(
        self, model: str, system: str, user: str, reasoning_effort: str = "minimal"
    ) -> tuple[str, dict[str, Any]]:
        self.calls += 1
        request: dict[str, Any] = {
            "model": model,
            # GPT-5 models reject the legacy ``max_tokens`` param.
            "max_completion_tokens": self.max_output_tokens,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        }
        if model.startswith("gpt-5"):
            # Reasoning tokens come out of max_completion_tokens. Polishing a
            # finished template needs none ("minimal"); writing prose from a
            # structured evidence payload benefits from a little ("low").
            request["reasoning_effort"] = reasoning_effort
        response = self._get_client().chat.completions.create(**request)
        text = (response.choices[0].message.content or "").strip()
        usage = getattr(response, "usage", None)
        meta = {
            "model": model,
            "input_tokens": getattr(usage, "prompt_tokens", None),
            "output_tokens": getattr(usage, "completion_tokens", None),
        }
        logger.info(
            "openai narration call model=%s in=%s out=%s",
            model, meta["input_tokens"], meta["output_tokens"],
        )
        return text, meta

    def polish(
        self,
        template_text: str,
        style: str = "friendly chess coach",
        max_words: int = 80,
    ) -> tuple[str, dict[str, Any]]:
        """Rewrite the deterministic template. Tiny payload by design."""
        payload = {
            "template_explanation": template_text,
            "style": style,
            "max_words": max_words,
            "forbidden_claims": FORBIDDEN_CLAIMS,
        }
        return self._complete(self.polish_model, POLISH_SYSTEM, json.dumps(payload, sort_keys=True))

    def premium(self, system: str, payload_json: str) -> tuple[str, dict[str, Any]]:
        """Structured-evidence narration on the premium model (explicit opt-in)."""
        return self._complete(self.premium_model, system, payload_json, reasoning_effort="low")
