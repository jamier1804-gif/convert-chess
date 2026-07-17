"""Deterministic chess diagnosis layer.

Nothing in this package calls an LLM.  It turns Stockfish output and board
facts into an :class:`AnalysisReport` which is safe to hand to a narrator.
"""

from .pipeline import AnalysisPipeline
from .report import AnalysisReport

__all__ = ["AnalysisPipeline", "AnalysisReport"]
