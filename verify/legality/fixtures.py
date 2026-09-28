"""Loads T002's YAML fixtures. Read-only — never write into verify/fixtures/,
that directory belongs to Codex (AGENTS.md's ownership table)."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import yaml

REPO_ROOT = Path(__file__).resolve().parents[2]
FIXTURES_ROOT = REPO_ROOT / "verify" / "fixtures"


@dataclass
class Fixture:
    id: str
    category: str
    origin: str
    fen: str
    expected_rejection: str | None
    why_this_is_bad: str
    path: Path
    is_known_good: bool


def load_legality_fixtures() -> list[Fixture]:
    """All known_bad and known_good fixtures with category: legality,
    regardless of which subdirectory they live in (T002 filed one legacy
    legality incident under known_bad/legality/ alongside the synthetic
    ones, so directory name alone isn't a reliable filter)."""
    fixtures: list[Fixture] = []
    for group, is_known_good in (("known_bad", False), ("known_good", True)):
        group_dir = FIXTURES_ROOT / group
        if not group_dir.is_dir():
            raise FileNotFoundError(
                f"{group_dir} not found — T002's fixtures aren't in this checkout "
                "(merge task/T002-known-bad before running this)."
            )
        for path in sorted(group_dir.glob("**/*.yaml")):
            data = yaml.safe_load(path.read_text(encoding="utf-8"))
            if data.get("category") != "legality":
                continue
            for required in ("id", "fen", "why_this_is_bad"):
                if required not in data:
                    raise ValueError(f"{path}: missing required field {required!r}")
            fixtures.append(
                Fixture(
                    id=data["id"],
                    category=data["category"],
                    origin=data.get("origin", "unknown"),
                    fen=data["fen"],
                    expected_rejection=data.get("expected_rejection"),
                    why_this_is_bad=data["why_this_is_bad"].strip(),
                    path=path,
                    is_known_good=is_known_good,
                )
            )
    return fixtures
