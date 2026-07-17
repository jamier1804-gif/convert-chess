"""OpenAIChatAdapter: Anthropic-shaped requests in, OpenAI chat calls out.

The adapter is driven through the real ToolLoopRunner so the round-trip the
production loop performs (tool_use -> tool message -> final text) is what's
tested, not just the translation helpers.
"""

import copy
import json
from types import SimpleNamespace

from app.agent import ToolLoopRunner
from app.agent_openai import OpenAIChatAdapter
from app.chesstools import ChessToolbox
from tests.fakes import make_fake_service

import chess

START = chess.STARTING_FEN


def openai_text(text):
    return SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=text, tool_calls=None))]
    )


def openai_tool_call(name, arguments, call_id="call_1", text=None):
    call = SimpleNamespace(
        id=call_id,
        function=SimpleNamespace(name=name, arguments=arguments),
    )
    return SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=text, tool_calls=[call]))]
    )


class ScriptedOpenAI:
    """Mimics the OpenAI client: records requests, returns canned responses."""

    def __init__(self, responses):
        self._responses = list(responses)
        self.requests: list[dict] = []
        self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

    def _create(self, **kwargs):
        self.requests.append(copy.deepcopy(kwargs))
        if not self._responses:
            raise AssertionError("scripted OpenAI client ran out of responses")
        return self._responses.pop(0)


def runner_for(client, **kwargs):
    adapter = OpenAIChatAdapter(client, reasoning_effort="low")
    return ToolLoopRunner(client_factory=lambda: adapter, model="gpt-5-nano", **kwargs)


def toolbox():
    return ChessToolbox(make_fake_service(), probe_depth=6)


def test_plain_answer_translates_request_and_response():
    client = ScriptedOpenAI([openai_text("Push the pawn.")])
    run = runner_for(client).run("sys", [{"role": "user", "content": "hi"}], toolbox())

    assert run.text == "Push the pawn."
    request = client.requests[0]
    assert request["model"] == "gpt-5-nano"
    assert "max_tokens" not in request
    assert request["max_completion_tokens"] == 2000
    assert request["reasoning_effort"] == "low"
    assert request["messages"][0] == {"role": "system", "content": "sys"}
    assert request["messages"][1] == {"role": "user", "content": "hi"}
    # Anthropic tool schemas become OpenAI function tools.
    first_tool = request["tools"][0]
    assert first_tool["type"] == "function"
    assert first_tool["function"]["name"] == "engine_lines"
    assert first_tool["function"]["parameters"]["type"] == "object"


def test_tool_round_trip():
    client = ScriptedOpenAI(
        [
            openai_tool_call("engine_lines", json.dumps({"fen": START}), call_id="call_7"),
            openai_text("Done."),
        ]
    )
    run = runner_for(client).run("sys", [{"role": "user", "content": "go"}], toolbox())

    assert run.text == "Done."
    assert run.tool_calls == 1
    assert run.tool_trace[0]["tool"] == "engine_lines"

    second = client.requests[1]["messages"]
    assistant = next(m for m in second if m["role"] == "assistant")
    assert assistant["tool_calls"][0]["id"] == "call_7"
    assert assistant["tool_calls"][0]["function"]["name"] == "engine_lines"
    tool_msg = next(m for m in second if m["role"] == "tool")
    assert tool_msg["tool_call_id"] == "call_7"
    assert "lines" in tool_msg["content"]


def test_budget_exhausted_sends_tool_choice_none_and_text_notice():
    client = ScriptedOpenAI(
        [
            openai_tool_call("engine_lines", json.dumps({"fen": START})),
            openai_text("Final answer."),
        ]
    )
    run = runner_for(client, max_tool_calls=1).run(
        "sys", [{"role": "user", "content": "go"}], toolbox()
    )

    assert run.text == "Final answer."
    second = client.requests[1]
    assert second["tool_choice"] == "none"
    # The budget notice text block becomes a plain user message after the tool result.
    assert second["messages"][-1]["role"] == "user"
    assert "budget" in second["messages"][-1]["content"].lower()


def test_narrate_omits_tools():
    client = ScriptedOpenAI([openai_text("Nice game.")])
    text = runner_for(client).narrate("sys", "summarise")
    assert text == "Nice game."
    assert "tools" not in client.requests[0]
    assert "tool_choice" not in client.requests[0]


def test_malformed_tool_arguments_become_empty_input():
    client = ScriptedOpenAI(
        [
            openai_tool_call("engine_lines", "{not json"),
            openai_text("Recovered."),
        ]
    )
    run = runner_for(client).run("sys", [{"role": "user", "content": "go"}], toolbox())
    assert run.text == "Recovered."
    # The dispatcher was still called; a missing fen yields the tool's own error payload.
    assert run.tool_trace[0]["input"] == {}
