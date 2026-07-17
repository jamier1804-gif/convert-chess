"""The coaching agent loop.

Runs Claude in a tool-use loop over the :mod:`chesstools` toolbox: the model
investigates the position with real engine/board tools, then writes its answer.
The Anthropic client is injectable so tests drive the loop with a scripted fake
and never touch the network.

Design notes
------------
* ``max_tool_calls`` bounds cost/latency. When the budget runs out the model is
  told to answer with what it has (``tool_choice: none``).
* No ``temperature`` / sampling params are sent — recent Claude models reject
  them, and coaching wants the model's default behaviour anyway.
* The loop keeps the full message list so a caller can append a follow-up (the
  grounding gate's repair feedback) and continue the same conversation.
"""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass, field
from typing import Any, Callable, Optional

from .chesstools import TOOL_SCHEMAS, ChessToolbox, dispatch_tool

logger = logging.getLogger("coach.agent")


class AgentError(RuntimeError):
    """The agent could not produce an answer (network/SDK/empty output)."""


@dataclass
class AgentRun:
    """Outcome of one loop execution (possibly continued later for repair)."""

    text: str
    messages: list[dict]  # full conversation so far, ready to be continued
    tool_calls: int = 0
    rounds: int = 0
    tool_trace: list[dict] = field(default_factory=list)


class ToolLoopRunner:
    """Drives one Claude tool-use conversation over a ChessToolbox."""

    def __init__(
        self,
        client_factory: Callable[[], Any],
        model: str,
        max_tokens: int = 2000,
        max_tool_calls: int = 12,
        max_rounds: int = 16,
    ) -> None:
        self._client_factory = client_factory
        self._client: Any = None
        self.model = model
        self.max_tokens = max_tokens
        self.max_tool_calls = max_tool_calls
        self.max_rounds = max_rounds

    def _get_client(self) -> Any:
        if self._client is None:
            self._client = self._client_factory()
        return self._client

    def narrate(self, system: str, user_text: str) -> str:
        """Make one tool-free call over an already validated report."""
        try:
            response = self._get_client().messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                system=system,
                messages=[{"role": "user", "content": user_text}],
                tools=[],
            )
        except Exception as exc:
            raise AgentError(f"model request failed: {exc}") from exc
        text = "".join(
            getattr(block, "text", "")
            for block in (getattr(response, "content", []) or [])
            if getattr(block, "type", None) == "text"
        ).strip()
        if not text:
            raise AgentError("model returned an empty narration")
        return text

    def run(
        self,
        system: str,
        messages: list[dict],
        toolbox: ChessToolbox,
        used_tool_calls: int = 0,
    ) -> AgentRun:
        """Run the loop until the model stops calling tools, then return its text.

        ``messages`` is mutated in place (tool results are appended), so passing
        an ``AgentRun.messages`` back in continues the same conversation.
        """
        client = self._get_client()
        tool_calls = used_tool_calls
        trace: list[dict] = []

        for round_no in range(1, self.max_rounds + 1):
            budget_left = self.max_tool_calls - tool_calls
            kwargs: dict = {
                "model": self.model,
                "max_tokens": self.max_tokens,
                "system": system,
                "messages": messages,
                "tools": TOOL_SCHEMAS,
            }
            if budget_left <= 0:
                kwargs["tool_choice"] = {"type": "none"}

            try:
                response = client.messages.create(**kwargs)
            except Exception as exc:
                raise AgentError(f"model request failed: {exc}") from exc

            content = list(getattr(response, "content", []) or [])
            tool_uses = [b for b in content if getattr(b, "type", None) == "tool_use"]
            text = "".join(
                getattr(b, "text", "") for b in content if getattr(b, "type", None) == "text"
            ).strip()

            messages.append({"role": "assistant", "content": _serialize_content(content)})

            if not tool_uses:
                if not text:
                    raise AgentError("model returned an empty answer")
                return AgentRun(
                    text=text,
                    messages=messages,
                    tool_calls=tool_calls,
                    rounds=round_no,
                    tool_trace=trace,
                )

            results = []
            for block in tool_uses:
                name = getattr(block, "name", "")
                tool_input = getattr(block, "input", {}) or {}
                output = dispatch_tool(toolbox, name, dict(tool_input))
                tool_calls += 1
                trace.append({"tool": name, "input": dict(tool_input), "output": output})
                results.append(
                    {
                        "type": "tool_result",
                        "tool_use_id": getattr(block, "id", ""),
                        "content": json.dumps(output, default=str),
                    }
                )

            user_content: list[dict] = list(results)
            if self.max_tool_calls - tool_calls <= 0:
                user_content.append(
                    {
                        "type": "text",
                        "text": (
                            "Research budget used up. Write your final answer now using "
                            "only what your tools already confirmed."
                        ),
                    }
                )
            messages.append({"role": "user", "content": user_content})

        raise AgentError("agent exceeded the maximum number of rounds")


def _serialize_content(content: list[Any]) -> list[dict]:
    """Turn SDK content blocks back into plain dicts for the next request."""
    out: list[dict] = []
    for block in content:
        btype = getattr(block, "type", None)
        if btype == "text":
            out.append({"type": "text", "text": getattr(block, "text", "")})
        elif btype == "tool_use":
            out.append(
                {
                    "type": "tool_use",
                    "id": getattr(block, "id", ""),
                    "name": getattr(block, "name", ""),
                    "input": dict(getattr(block, "input", {}) or {}),
                }
            )
        elif btype == "thinking":  # never re-send thinking blocks
            continue
    return out


def anthropic_client_factory(api_key: Optional[str] = None) -> Callable[[], Any]:
    """Lazily construct the real Anthropic client (reads env key when unset).

    A hard per-request timeout keeps one slow model call from stalling the
    whole coaching request — the endpoint would rather fall back than hang.
    """

    def factory() -> Any:
        from anthropic import Anthropic

        kwargs: dict = {"timeout": 90.0, "max_retries": 1}
        if api_key:
            kwargs["api_key"] = api_key
        return Anthropic(**kwargs)

    return factory
