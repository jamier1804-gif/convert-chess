"""CoachService: briefing → agent → grounding gate → repair → fallback."""

from types import SimpleNamespace

from app.agent import ToolLoopRunner
from app.coach import (
    CoachService,
    build_system_prompt,
    extract_answer,
    fallback_explanation,
    move_label,
    render_move_briefing,
    white_cp_after,
)
from app.game_analysis import analyse_single_move
from tests.fakes import make_fake_service

START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"


def text_block(text):
    return SimpleNamespace(type="text", text=text)


def response(*blocks):
    return SimpleNamespace(content=list(blocks))


class ScriptedClient:
    def __init__(self, responses):
        self._responses = list(responses)
        self.requests: list[dict] = []
        self.messages = self

    def create(self, **kwargs):
        import copy

        self.requests.append(copy.deepcopy(kwargs))  # runner mutates messages
        return self._responses.pop(0)


def service_with(responses, engine=None):
    engine = engine or make_fake_service()
    client = ScriptedClient(responses)
    runner = ToolLoopRunner(client_factory=lambda: client, model="test-model")
    return CoachService(runner, engine, probe_depth=6), client


def analysed_move(uci="e2e4"):
    return analyse_single_move(START, uci, make_fake_service(), depth=6, multipv=2)


# -- prompts & briefing ----------------------------------------------------- #


def test_system_prompt_carries_the_persona_rules():
    prompt = build_system_prompt("explain", "serious", 900)
    for needle in ("coach", "play_line", "NEVER mention engines", "beginner"):
        assert needle in prompt, needle
    assert "roast" not in prompt.lower()

    roast = build_system_prompt("chat", "roast", 2300)
    assert "roast the MOVE" in roast
    assert "expert" in roast


def test_briefing_contains_fens_verdict_and_lines():
    move = analysed_move()
    briefing = render_move_briefing(move)
    assert move.fen_before in briefing
    assert move.fen_after in briefing
    assert move_label(move) in briefing
    assert "Engine verdict" in briefing


def test_white_cp_after_is_white_pov():
    move = analysed_move()
    # FakeEngine gives the reply side +30 → the mover (White) stands at -30.
    assert white_cp_after(move) == -30


def test_extract_answer_discards_working_notes():
    raw = "Confirmed everything.\n<answer>You dropped the knight.</answer>"
    assert extract_answer(raw) == "You dropped the knight."
    # Untagged output is used whole; stray tags are stripped.
    assert extract_answer("Plain answer.") == "Plain answer."
    assert extract_answer("<answer>Half-tagged answer.") == "Half-tagged answer."


def test_working_notes_outside_answer_tags_never_reach_the_student():
    move = analysed_move()
    service, _ = service_with(
        [
            response(
                text_block(
                    "The geometry confirms it — that's all I need.\n"
                    "<answer>The move loses the knight; there was no defender.</answer>"
                )
            )
        ]
    )
    answer = service.explain_move(move)
    assert answer == "The move loses the knight; there was no defender."


# -- happy path -------------------------------------------------------------- #


def test_explain_returns_grounded_agent_answer():
    move = analysed_move()
    service, client = service_with(
        [response(text_block("That pawn push loosens your king cover a bit."))]
    )
    answer = service.explain_move(move, player_rating=1200, tone="serious")
    assert answer == "That pawn push loosens your king cover a bit."
    # The briefing travelled in the user message.
    first_user = client.requests[0]["messages"][0]["content"]
    assert "BRIEFING" in first_user and move.fen_before in first_user


def test_chat_includes_history_and_question():
    move = analysed_move()
    service, client = service_with([response(text_block("Yes — trade the queens."))])
    answer = service.chat(
        question="Should I trade queens?",
        fen=START,
        move=move,
        history=[{"role": "user", "content": "earlier q"}, {"role": "assistant", "content": "earlier a"}],
        player_rating=1500,
        tone="serious",
    )
    assert answer == "Yes — trade the queens."
    user_text = client.requests[0]["messages"][0]["content"]
    assert "Should I trade queens?" in user_text
    assert "earlier q" in user_text and "Earlier in this conversation" in user_text


def test_chat_without_played_move_uses_position_briefing():
    service, client = service_with([response(text_block("Develop the knight first."))])
    answer = service.chat(question="What's the plan?", fen=START)
    assert answer == "Develop the knight first."
    assert "Side to move: White" in client.requests[0]["messages"][0]["content"]


def test_chat_anchors_context_positions():
    after_e4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
    # The answer cites a line only legal from the explored position ("e5 Nf3"
    # doesn't replay from the start position).
    service, client = service_with([response(text_block("Here e5 Nf3 is natural."))])
    answer = service.chat(
        question="what now?",
        fen=START,
        context_positions=[{"fen": after_e4, "label": "the board you explored"}],
    )
    assert answer == "Here e5 Nf3 is natural."
    assert after_e4 in client.requests[0]["messages"][0]["content"]


# -- grounding repair & fallback --------------------------------------------- #


def test_ungrounded_answer_triggers_repair_feedback():
    move = analysed_move()
    service, client = service_with(
        [
            # Draft cites an impossible line from the start position.
            response(text_block("After e4 e5 Qxf7 you are winning material.")),
            response(text_block("After e4 you simply develop faster.")),
        ]
    )
    answer = service.explain_move(move)
    assert answer == "After e4 you simply develop faster."
    repair = client.requests[1]["messages"][-1]["content"]
    assert "GROUNDING CHECK" in repair and "Qxf7" in repair


def test_repeated_grounding_failure_falls_back():
    move = analysed_move()
    bad = response(text_block("After e4 e5 Qxf7 wins."))
    service, _ = service_with([bad, response(text_block("Still e4 e5 Qxf7 wins.")),
                               response(text_block("Again e4 e5 Qxf7 wins."))])
    answer = service.explain_move(move)
    assert answer == fallback_explanation(move)


def test_no_runner_means_deterministic_fallback():
    move = analysed_move()
    service = CoachService(None, make_fake_service(), probe_depth=6)
    assert service.explain_move(move) == fallback_explanation(move)
    chat_answer = service.chat(question="plan?", fen=START)
    assert chat_answer  # honest fallback, never an exception


def test_fallback_explanation_is_itself_grounded():
    from app.coach import _briefing_sans
    from app.grounding import check_answer

    move = analysed_move()
    report = check_answer(
        fallback_explanation(move),
        anchors=[move.fen_before, move.fen_after],
        known_sans=_briefing_sans(move),
        mate_ok=True,  # fallback may name mate only for allowed/missed mate classes
    )
    assert report.ok, report.violations
