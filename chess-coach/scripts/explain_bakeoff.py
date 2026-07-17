"""Bake-off: the same verified facts, four different mouths.

Runs real positions through: (1) gpt-5-nano premium-compose (current prod),
(2) gpt-5-mini premium-compose, (3) claude-sonnet-5 composing from the same
narrator payload, (4) the full Claude agent (tool loop + grounding gate).
Prints outputs side by side with latency + token cost so quality/cost is a
choice made with eyes, not vibes.

Run from chess-coach/:  PYTHONPATH=. .venv/bin/python scripts/explain_bakeoff.py
"""

import json
import time

from app.analysis.pipeline import AnalysisPipeline
from app.engine import get_engine_service
from app.explanation.narrator import SYSTEM, StructuredNarrator, validate_response
from app.explanation.openai_provider import OpenAINarrationProvider

CASES = [
    {
        "label": "Qf4?? abandons the c3 knight (your move)",
        "fen": "3q2k1/5pbp/2p3p1/p7/1P6/P1NP4/3Q1PPP/3RR1K1 w - - 0 19",
        "uci": "d2f4",
        "mover": "user",
    },
    {
        "label": "...Na5? lets the g-pawn run (their move)",
        "fen": "2k2rn1/1ppq1pR1/p1n5/3p2P1/3P1Q2/P1N2P2/1PP1N3/2K5 b - - 0 21",
        "uci": "c6a5",
        "mover": "opponent",
    },
]

RATING = 1350


def openai_compose(report, model: str) -> tuple[str, float, str]:
    provider = OpenAINarrationProvider(premium_model=model, max_output_tokens=800)
    narrator = StructuredNarrator(provider=provider, mode="openai_premium", cache={})
    t0 = time.time()
    text = narrator.explain(report, RATING)
    meta = narrator.last_narration
    cost = (meta.get("input_tokens") or 0) / 1e6 * 0.05 + (meta.get("output_tokens") or 0) / 1e6 * 0.4
    return text, time.time() - t0, f"~${cost:.5f} ({meta.get('source')})"


def anthropic_compose(report, model: str) -> tuple[str, float, str]:
    from anthropic import Anthropic

    from app.config import get_settings

    client = Anthropic(api_key=get_settings().anthropic_api_key or None, timeout=90.0)
    payload = json.dumps(report.narrator_payload(RATING), sort_keys=True)
    t0 = time.time()
    response = client.messages.create(
        model=model,
        max_tokens=700,
        system=SYSTEM,
        messages=[{"role": "user", "content": payload}],
    )
    text = "".join(b.text for b in response.content if getattr(b, "type", "") == "text").strip()
    ok = validate_response(text, report)
    usage = response.usage
    cost = usage.input_tokens / 1e6 * 3.0 + usage.output_tokens / 1e6 * 15.0
    return text, time.time() - t0, f"~${cost:.4f} (validator: {'pass' if ok else 'FAIL'})"


def agent_explain(engine, case) -> tuple[str, float, str]:
    from app.agent import ToolLoopRunner, anthropic_client_factory
    from app.coach import CoachService
    from app.config import get_settings
    from app.game_analysis import analyse_single_move

    runner = ToolLoopRunner(
        client_factory=anthropic_client_factory(get_settings().anthropic_api_key or None),
        model="claude-opus-4-8",
        max_tokens=2000,
        max_tool_calls=12,
    )
    service = CoachService(runner, engine, probe_depth=14)
    move = analyse_single_move(case["fen"], case["uci"], engine, depth=15, multipv=3)
    t0 = time.time()
    text = service.explain_move(move, player_rating=RATING, tone="serious", mover=case["mover"])
    return text, time.time() - t0, "~$0.03-0.08 (agent, grounded)"


def main() -> None:
    engine = get_engine_service()
    for case in CASES:
        print("=" * 78)
        print(case["label"])
        print("=" * 78)
        report = AnalysisPipeline(engine).analyse_move(
            case["fen"], case["uci"], depth=15, multipv=3, mover=case["mover"]
        )
        for name, fn in [
            ("gpt-5-nano (current prod)", lambda: openai_compose(report, "gpt-5-nano")),
            ("gpt-5-mini", lambda: openai_compose(report, "gpt-5-mini")),
            ("claude-sonnet-5 (compose)", lambda: anthropic_compose(report, "claude-sonnet-5")),
            ("claude-opus agent (July-3 recipe)", lambda: agent_explain(engine, case)),
        ]:
            try:
                text, secs, cost = fn()
                print(f"\n--- {name}  [{secs:.1f}s, {cost}] ---")
                print(text)
            except Exception as exc:  # bake-off must not die on one variant
                print(f"\n--- {name} ---\nERROR: {exc}")
        print()
    engine.close()


if __name__ == "__main__":
    main()
