"""OpenAI adapter for the coaching agent loop.

``ToolLoopRunner`` (:mod:`app.agent`) speaks the Anthropic Messages API shape:
a separate ``system`` string, content-block messages, ``tool_use`` /
``tool_result`` blocks. Rather than fork the loop — and the grounding gate and
repair flow built on top of it — this module wraps the OpenAI client in a thin
adapter that accepts those requests and returns Anthropic-shaped responses.

Design notes
------------
* GPT-5 family models reject ``max_tokens``; the adapter sends
  ``max_completion_tokens``, whose budget also covers hidden reasoning tokens.
* ``reasoning_effort`` is passed so the reasoning spend stays bounded and the
  budget above is mostly available for the visible answer.
* As on the Anthropic path, no sampling params (``temperature`` etc.) are sent.
"""

from __future__ import annotations

import json
from types import SimpleNamespace
from typing import Any, Callable, Optional


class OpenAIChatAdapter:
    """Presents the Anthropic client surface (``.messages.create``) over OpenAI."""

    def __init__(self, client: Any, reasoning_effort: str = "low") -> None:
        self.messages = _Messages(client, reasoning_effort)


class _Messages:
    def __init__(self, client: Any, reasoning_effort: str) -> None:
        self._client = client
        self._reasoning_effort = reasoning_effort

    def create(
        self,
        *,
        model: str,
        max_tokens: int,
        system: str,
        messages: list[dict],
        tools: list[dict],
        tool_choice: Optional[dict] = None,
    ) -> SimpleNamespace:
        request: dict = {
            "model": model,
            "max_completion_tokens": max_tokens,
            "messages": _to_openai_messages(system, messages),
        }
        if self._reasoning_effort:
            request["reasoning_effort"] = self._reasoning_effort
        if tools:
            request["tools"] = [_to_openai_tool(t) for t in tools]
            if tool_choice and tool_choice.get("type") == "none":
                request["tool_choice"] = "none"
        response = self._client.chat.completions.create(**request)
        return _to_anthropic_response(response)


def _to_openai_tool(tool: dict) -> dict:
    return {
        "type": "function",
        "function": {
            "name": tool["name"],
            "description": tool.get("description", ""),
            "parameters": tool.get("input_schema", {"type": "object"}),
        },
    }


def _to_openai_messages(system: str, messages: list[dict]) -> list[dict]:
    out: list[dict] = [{"role": "system", "content": system}]
    for message in messages:
        role = message.get("role", "user")
        content = message.get("content")
        if isinstance(content, str):
            out.append({"role": role, "content": content})
            continue

        blocks = list(content or [])
        if role == "assistant":
            texts = [b.get("text", "") for b in blocks if b.get("type") == "text"]
            tool_calls = [
                {
                    "id": b.get("id", ""),
                    "type": "function",
                    "function": {
                        "name": b.get("name", ""),
                        "arguments": json.dumps(b.get("input") or {}),
                    },
                }
                for b in blocks
                if b.get("type") == "tool_use"
            ]
            entry: dict = {"role": "assistant", "content": "\n".join(t for t in texts if t) or None}
            if tool_calls:
                entry["tool_calls"] = tool_calls
            out.append(entry)
            continue

        # User turn. OpenAI requires each tool result as its own "tool" message
        # directly after the assistant call; trailing text (e.g. the budget
        # notice or a grounding-repair request) becomes a normal user message.
        texts = []
        for block in blocks:
            btype = block.get("type")
            if btype == "tool_result":
                out.append(
                    {
                        "role": "tool",
                        "tool_call_id": block.get("tool_use_id", ""),
                        "content": block.get("content", ""),
                    }
                )
            elif btype == "text":
                texts.append(block.get("text", ""))
        if texts:
            out.append({"role": "user", "content": "\n".join(texts)})
    return out


def _to_anthropic_response(response: Any) -> SimpleNamespace:
    message = response.choices[0].message
    blocks: list[SimpleNamespace] = []
    text = getattr(message, "content", None)
    if text:
        blocks.append(SimpleNamespace(type="text", text=text))
    for call in getattr(message, "tool_calls", None) or []:
        function = getattr(call, "function", None)
        try:
            arguments = json.loads(getattr(function, "arguments", "") or "{}")
        except json.JSONDecodeError:
            arguments = {}
        if not isinstance(arguments, dict):
            arguments = {}
        blocks.append(
            SimpleNamespace(
                type="tool_use",
                id=getattr(call, "id", ""),
                name=getattr(function, "name", ""),
                input=arguments,
            )
        )
    return SimpleNamespace(content=blocks)


def openai_client_factory(
    api_key: Optional[str] = None, reasoning_effort: str = "low"
) -> Callable[[], Any]:
    """Lazily construct the adapted OpenAI client (reads env key when unset).

    Same hard per-request timeout rationale as ``anthropic_client_factory``:
    the endpoint would rather fall back than hang.
    """

    def factory() -> Any:
        from openai import OpenAI

        kwargs: dict = {"timeout": 90.0, "max_retries": 1}
        if api_key:
            kwargs["api_key"] = api_key
        return OpenAIChatAdapter(OpenAI(**kwargs), reasoning_effort=reasoning_effort)

    return factory
