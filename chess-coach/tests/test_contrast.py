"""Contrast-position generator.

Candidate generation (which piece gets removed, board validity) is pure and
tested without an engine. The end-to-end "is the flipped position actually
safe" claim can only be verified by a real Stockfish, so that part is an
integration test — skipped automatically when Stockfish isn't available,
mirroring tests/test_game_analysis_integration.py.
"""

import os
import shutil

import chess
import pytest

from app.analysis.contrast import _removal_candidates, _target_square, generate_contrast
from app.analysis.thinking_error import DESTINATION_SAFETY, DID_NOT_SCAN_FORCING, FORGOT_RESPONSIBILITY

STOCKFISH_PATH = os.environ.get("STOCKFISH_PATH", "stockfish")
_HAVE_STOCKFISH = shutil.which(STOCKFISH_PATH) is not None

# Queen captures a knight-defended pawn on d5; only the defending knight and
# both kings are on the board, so removing the knight is the unambiguous fix.
POISONED_PAWN_FEN = "4k3/8/5n2/3p4/8/8/3Q4/4K3 w - - 0 1"


def test_target_square_for_destination_safety_is_the_moves_destination():
    played = chess.Move.from_uci("d2d5")
    assert _target_square(DESTINATION_SAFETY, played, None) == chess.D5


def test_target_square_for_forgot_responsibility_reads_material_tactic_lost_square():
    played = chess.Move.from_uci("g1f3")
    sq = _target_square(FORGOT_RESPONSIBILITY, played, {"lost_square": "c3"})
    assert sq == chess.C3


def test_target_square_is_none_without_material_tactic():
    played = chess.Move.from_uci("g1f3")
    assert _target_square(FORGOT_RESPONSIBILITY, played, None) is None


def test_target_square_is_none_for_unsupported_category():
    played = chess.Move.from_uci("g1f3")
    assert _target_square(DID_NOT_SCAN_FORCING, played, {"lost_square": "c3"}) is None


def test_removal_candidates_remove_one_attacker_and_stay_valid():
    candidates = list(_removal_candidates(POISONED_PAWN_FEN, chess.D5, True))
    assert len(candidates) == 1
    mutated_fen, square_name, piece_name = candidates[0]
    assert square_name == "d5"
    assert piece_name == "knight"
    mutated = chess.Board(mutated_fen)
    assert mutated.is_valid()
    assert mutated.piece_at(chess.F6) is None  # the knight is gone
    assert mutated.piece_at(chess.D2) is not None  # nothing else touched


def test_removal_candidates_never_remove_a_king():
    # A king "attacking" the target square must never be a removal candidate.
    fen = "8/8/8/3k4/8/8/3Q4/4K3 w - - 0 1"
    candidates = list(_removal_candidates(fen, chess.D5, True))
    assert all(name != "king" for _, _, name in candidates)


def test_generate_contrast_returns_none_for_unsupported_category():
    assert (
        generate_contrast(
            fen_before=POISONED_PAWN_FEN,
            played_uci="d2d5",
            thinking_error_type=DID_NOT_SCAN_FORCING,
            material_tactic=None,
            engine=None,  # never reached — no recipe means no engine call
        )
        is None
    )


pytestmark_engine = pytest.mark.skipif(
    not _HAVE_STOCKFISH, reason=f"Stockfish not found (looked for {STOCKFISH_PATH!r})"
)


@pytest.fixture(scope="module")
def real_engine():
    from app.engine import EngineService

    svc = EngineService(STOCKFISH_PATH)
    yield svc
    svc.close()


@pytestmark_engine
def test_poisoned_pawn_contrast_removes_the_defender_and_verifies_safety(real_engine):
    from app.analysis import AnalysisPipeline

    report = AnalysisPipeline(real_engine).analyse_move(
        POISONED_PAWN_FEN, "d2d5", depth=12, multipv=3
    )
    assert report.thinking_error.type == DESTINATION_SAFETY

    contrast = generate_contrast(
        fen_before=POISONED_PAWN_FEN,
        played_uci="d2d5",
        thinking_error_type=report.thinking_error.type,
        material_tactic=report.material_tactic,
        engine=real_engine,
        depth=12,
    )
    assert contrast is not None
    assert contrast["candidate_move_san"] == "Qxd5"
    assert contrast["original_answer"] == "unsafe"
    assert contrast["contrast_answer"] == "safe"
    assert contrast["pieces_changed"] == 1

    mutated = chess.Board(contrast["contrast_fen"])
    assert mutated.is_valid()
    assert mutated.piece_at(chess.F6) is None
    # The SAME move the player played is now legal and, per the recipe's own
    # claim, no longer loses material.
    move = chess.Move.from_uci(contrast["candidate_move_uci"])
    assert move in mutated.legal_moves


@pytestmark_engine
def test_no_contrast_when_the_position_has_no_deterministic_recipe(real_engine):
    from app.analysis import AnalysisPipeline

    # A quiet opening move has no material_tactic / destination-safety story
    # at all — nothing to generate a contrast for.
    start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
    report = AnalysisPipeline(real_engine).analyse_move(start, "e2e4", depth=8, multipv=3)
    contrast = generate_contrast(
        fen_before=start,
        played_uci="e2e4",
        thinking_error_type=report.thinking_error.type if report.thinking_error else "unknown",
        material_tactic=report.material_tactic,
        engine=real_engine,
        depth=8,
    )
    assert contrast is None
