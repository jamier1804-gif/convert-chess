"""Loads the canonical legality rejection codes from docs/REJECTION_CODES.md's
"Legality" table at runtime — never hard-coded here — so this checker can't
silently drift from the tech lead's file (AGENTS.md: "The tech lead owns this
file. Use these exact spellings everywhere.").
"""

from __future__ import annotations

import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
REJECTION_CODES_PATH = REPO_ROOT / "docs" / "REJECTION_CODES.md"

# A markdown table cell that looks like a CODE_NAME (all caps, digits,
# underscores) — used to pull codes out of the table without hard-coding them.
_CODE_CELL_RE = re.compile(r"^[A-Z][A-Z0-9_]*$")


def _load_section_codes(heading_prefix: str) -> frozenset[str]:
    if not REJECTION_CODES_PATH.is_file():
        raise FileNotFoundError(f"{REJECTION_CODES_PATH} not found")
    codes: set[str] = set()
    in_section = False
    for line in REJECTION_CODES_PATH.read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            in_section = line.strip().startswith(heading_prefix)
            continue
        if not in_section:
            continue
        stripped = line.strip()
        if not stripped.startswith("|"):
            continue
        cells = [c.strip() for c in stripped.strip("|").split("|")]
        first = cells[0] if cells else ""
        if first in ("Code", "") or set(first) <= {"-", ":"}:
            continue  # header row or separator row
        if _CODE_CELL_RE.match(first):
            codes.add(first)
    if not codes:
        raise ValueError(f"parsed zero codes for section {heading_prefix!r} — table format changed?")
    return frozenset(codes)


# The Legality table — every code check_fen() in checker.py is allowed to emit.
LEGALITY_CODES: frozenset[str] = _load_section_codes("## Legality")

# The Content consistency table — STM_MISMATCH, CHAIN_BREAK (census v2).
CONTENT_CONSISTENCY_CODES: frozenset[str] = _load_section_codes("## Content consistency")
