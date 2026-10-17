#!/usr/bin/env python3
"""
Plain-assert tests for blunder_rejection_reason (scripts/generate_safe_or_blunder.py).

Run with: python3 scripts/test_safe_or_blunder_filter.py
No Stockfish needed — blunder_rejection_reason is a pure function.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from generate_safe_or_blunder import blunder_rejection_reason


def test_drill_380_already_lost_before_via_tablebase():
    # 6r1/6P1/4k1K1/8/7P/8/8/8 b - - 2 56, proposed Ke7. 5 pieces; Syzygy: loss for
    # Black, all 13 legal moves lose. Ra8/Rb8/Rc8/Ke5 last 61 moves vs 25 for Rxg7+;
    # Stockfish prefers Ke5/Rc8/Ra8, so best_uci is Ke5. cps illustrative.
    reason = blunder_rejection_reason(
        before_cp=-1500,
        best_uci="e6e5",
        proposed_uci="e6e7",
        after_blunder_cp=-1600,
        tb_root="loss",
    )
    assert reason == "already_lost_before", reason


def test_drill_565_already_lost_before_via_cp():
    # 8/8/8/R7/P7/1P3p2/4r3/2K3k1 w - - 1 52, proposed Rg5+. Lichess TB: loss for White,
    # every move loses. Engine best is a5a6 at about -893.
    reason = blunder_rejection_reason(
        before_cp=-893,
        best_uci="a5a6",
        proposed_uci="a5g5",
        after_blunder_cp=-9984,
    )
    assert reason == "already_lost_before", reason


def test_drill_637_already_lost_before_via_cp():
    # 8/8/8/pp6/5kp1/PP6/6P1/6K1 w - - 0 1, proposed Kf2 — already deep in mate-score territory.
    reason = blunder_rejection_reason(
        before_cp=-9965,
        best_uci="g1f1",
        proposed_uci="g1f2",
        after_blunder_cp=-9978,
    )
    assert reason == "already_lost_before", reason


def test_engine_best_is_not_a_blunder():
    reason = blunder_rejection_reason(
        before_cp=50,
        best_uci="e2e4",
        proposed_uci="e2e4",
        after_blunder_cp=50,
    )
    assert reason == "blunder_is_engine_best", reason


def test_no_result_band_change_winning_to_winning():
    reason = blunder_rejection_reason(
        before_cp=900,
        best_uci="d1d8",
        proposed_uci="d1d5",
        after_blunder_cp=700,
    )
    assert reason == "no_result_band_change", reason


def test_genuine_blunder_winning_to_losing():
    reason = blunder_rejection_reason(
        before_cp=200,
        best_uci="d1d8",
        proposed_uci="d1d5",
        after_blunder_cp=-200,
    )
    assert reason is None, reason


def test_slightly_worse_into_mate_is_a_blunder():
    # e.g. sob:1073 Rxe6, -149 -> mated: from holdable into lost is a real blunder.
    reason = blunder_rejection_reason(
        before_cp=-150,
        best_uci="a1a2",
        proposed_uci="e1e6",
        after_blunder_cp=-10_000,
    )
    assert reason is None, reason


def test_lost_to_more_lost_is_not_a_blunder():
    reason = blunder_rejection_reason(
        before_cp=-310,
        best_uci="a1a2",
        proposed_uci="e1e6",
        after_blunder_cp=-800,
    )
    assert reason == "already_lost_before", reason


def test_equal_into_minus_269_is_a_blunder():
    # sob:394: 0 -> -269 goes from holdable into the losing band (<= -200): a kept blunder.
    reason = blunder_rejection_reason(
        before_cp=0,
        best_uci="a1a2",
        proposed_uci="e1e6",
        after_blunder_cp=-269,
    )
    assert reason is None, reason


def main():
    tests = [
        test_drill_380_already_lost_before_via_tablebase,
        test_drill_565_already_lost_before_via_cp,
        test_drill_637_already_lost_before_via_cp,
        test_engine_best_is_not_a_blunder,
        test_no_result_band_change_winning_to_winning,
        test_genuine_blunder_winning_to_losing,
        test_slightly_worse_into_mate_is_a_blunder,
        test_lost_to_more_lost_is_not_a_blunder,
        test_equal_into_minus_269_is_a_blunder,
    ]
    for t in tests:
        t()
        print(f"PASS  {t.__name__}")
    print(f"\n{len(tests)} tests passed.")


if __name__ == "__main__":
    main()
