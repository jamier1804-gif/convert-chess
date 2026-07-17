"""ToolLoopRunner: the tool-use conversation loop with a scripted client."""

from types import SimpleNamespace

import chess
import pytest

from app.agent import AgentError, ToolLoopRunner
from app.chesstools import ChessToolbox
from tests.fakes import make_fake_service

START = chess.STARTING_FEN


def text_block(text):
    return SimpleNamespace(type="text", text=text)


def tool_block(name, tool_input, block_id="tu_1"):
    return SimpleNamespace(type="tool_use", name=name, input=tool_input, id=block_id)


def response(*blocks):
    return SimpleNamespace(content=list(blocks))


class ScriptedClient:
    """Returns canned responses in order; records every request.

    Requests are deep-copied because the runner mutates the messages list in
    place between calls.
    """

    def __init__(self, responses):
        self._responses = list(responses)
        self.requests: list[dict] = []
        self.messages = self  # client.messages.create(...)

    def create(self, **kwargs):
        import copy

        self.requests.append(copy.deepcopy(kwargs))
        if not self._responses:
            raise AssertionError("scripted client ran out of responses")
        return self._responses.pop(0)


def runner_for(client, **kwargs):
    return ToolLoopRunner(client_factory=lambda: client, model="test-model", **kwargs)


def toolbox():
    return ChessToolbox(make_fake_service(), probe_depth=6)


def test_plain_answer_no_tools():
    client = ScriptedClient([response(text_block("Just push the pawn."))])
    run = runner_for(client).run("sys", [{"role": "user", "content": "hi"}], toolbox())
    assert run.text == "Just push the pawn."
    assert run.tool_calls == 0
    assert client.requests[0]["system"] == "sys"
    assert client.requests[0]["tools"]  # toolbox is offered


def test_tool_round_then_answer():
    client = ScriptedClient(
        [
            response(tool_block("engine_lines", {"fen": START})),
            response(text_block("e4 is the classic choice.")),
        ]
    )
    tb = toolbox()
    run = runner_for(client).run("sys", [{"role": "user", "content": "best move?"}], tb)
    assert run.text == "e4 is the classic choice."
    assert run.tool_calls == 1
    assert run.tool_trace[0]["tool"] == "engine_lines"
    # The tool result was fed back to the model.
    followup = client.requests[1]["messages"]
    assert followup[-1]["role"] == "user"
    assert followup[-1]["content"][0]["type"] == "tool_result"
    assert START in tb.visited_fens


def test_budget_exhaustion_forces_final_answer():
    client = ScriptedClient(
        [
            response(tool_block("engine_lines", {"fen": START})),
            response(text_block("Final answer with what I have.")),
        ]
    )
    run = runner_for(client, max_tool_calls=1).run(
        "sys", [{"role": "user", "content": "q"}], toolbox()
    )
    assert run.text == "Final answer with what I have."
    # After the budget is spent the model is told to answer and tools are off.
    final_request = client.requests[1]
    assert final_request.get("tool_choice") == {"type": "none"}
    budget_note = final_request["messages"][-1]["content"][-1]
    assert budget_note["type"] == "text" and "budget" in budget_note["text"].lower()


def test_empty_answer_raises():
    client = ScriptedClient([response()])
    with pytest.raises(AgentError):
        runner_for(client).run("sys", [{"role": "user", "content": "q"}], toolbox())


def test_client_failure_raises_agent_error():
    class BoomClient:
        def __init__(self):
            self.messages = self

        def create(self, **kwargs):
            raise RuntimeError("network down")

    with pytest.raises(AgentError):
        runner_for(BoomClient()).run("sys", [{"role": "user", "content": "q"}], toolbox())


def test_conversation_can_be_continued_for_repair():
    client = ScriptedClient(
        [
            response(text_block("Draft with a bad line.")),
            response(text_block("Fixed answer.")),
        ]
    )
    runner = runner_for(client)
    tb = toolbox()
    run = runner.run("sys", [{"role": "user", "content": "q"}], tb)
    run.messages.append({"role": "user", "content": "fix the line"})
    run2 = runner.run("sys", run.messages, tb, used_tool_calls=run.tool_calls)
    assert run2.text == "Fixed answer."
    # Second request contains the whole prior conversation.
    assert len(client.requests[1]["messages"]) == 3
