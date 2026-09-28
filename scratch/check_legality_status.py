#!/usr/bin/env python3
"""Print python-chess Board.status() results for the T002 Part A fixtures."""

from pathlib import Path
import re

import chess


ROOT = Path(__file__).resolve().parents[1]
FIXTURE_DIR = ROOT / "verify" / "fixtures" / "known_bad" / "legality"
ID_RE = re.compile(r'^id: ([A-Z0-9-]+)$', re.MULTILINE)
FEN_RE = re.compile(r'^fen: "([^"]+)"$', re.MULTILINE)


def required_match(pattern: re.Pattern[str], text: str, path: Path) -> str:
    match = pattern.search(text)
    if match is None:
        raise ValueError(f"missing required field in {path}")
    return match.group(1)


def status_names(status: chess.Status) -> str:
    if status == chess.STATUS_VALID:
        return "VALID"
    names = [
        name.removeprefix("STATUS_")
        for name, value in vars(chess).items()
        if name.startswith("STATUS_") and value and status & value
    ]
    return " | ".join(names)


print(f"python-chess {chess.__version__}")
print("| Fixture | Board.status() integer | Flags |")
print("|---|---:|---|")
paths = sorted(FIXTURE_DIR.glob("KB-LEGAL-*.yaml"))
if not paths:
    raise RuntimeError(f"no Part A fixtures found in {FIXTURE_DIR}")

for path in paths:
    text = path.read_text(encoding="utf-8")
    fixture_id = required_match(ID_RE, text, path)
    fen = required_match(FEN_RE, text, path)
    board = chess.Board(fen)
    status = board.status()
    print(f"| {fixture_id} | {int(status)} | {status_names(status)} |")
