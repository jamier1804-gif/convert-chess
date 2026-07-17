"""Wraps the eval harness for pytest.

The engine-backed run is skipped when Stockfish isn't available; the case
definitions are always sanity-checked (they need no engine).
"""

import shutil

import pytest

from evals.cases import CASES
from evals.run import STOCKFISH_PATH, main

_HAVE_STOCKFISH = shutil.which(STOCKFISH_PATH) is not None


def test_cases_are_well_formed():
    names = [c.name for c in CASES]
    assert len(names) >= 5
    assert len(names) == len(set(names)), "case names must be unique"
    for c in CASES:
        assert c.move_side in ("white", "black")
        assert c.min_classification in (
            "inaccuracy", "mistake", "blunder", "missed_mate", "allowed_mate"
        )


@pytest.mark.skipif(not _HAVE_STOCKFISH, reason="Stockfish not installed")
def test_all_eval_cases_pass():
    # main() returns the number of failed cases; 0 means everything passed.
    assert main([]) == 0
