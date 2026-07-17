"""Mechanical grounding checks for the coach's final answer.

The agent researched the position with real tools, so its claims *should* be
true — this gate catches the cases where the prose drifted from the research:

* every move it names must be legal somewhere the agent actually looked
  (an "anchor" position from the tool run), and every multi-move line it cites
  must replay legally, in order, from one of those anchors;
* mate talk requires the tools to have actually reported a mate (or a cited
  line that ends in checkmate);
* engine-speak (centipawns, "+2.3", "eval") is a style violation — the coach
  never shows the machinery;
* a flat "White/Black is winning" claim must not contradict the engine's view
  of the position under discussion.

Violations are written for the *model* — they go back into the conversation as
repair feedback, so they say precisely what to fix.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Optional

import chess

# SAN with optional promotion and check/mate suffix. Bare pawn squares ("e4")
# are matched too — they are disambiguated by context below.
_SAN_TOKEN = re.compile(
    r"(?:O-O-O|O-O|0-0-0|0-0|[KQRBN][a-h1-8]?x?[a-h][1-8](?:=[QRBN])?"
    r"|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][1-8](?:=[QRBN])?)[+#]?"
)
_MOVE_NUMBER = re.compile(r"\b\d{1,3}\.(?:\.\.)?")
_MATE_TALK = re.compile(r"#|\b(?:checkmates?|checkmated|mate|mating|mated)\b", re.I)
_ENGINE_SPEAK = re.compile(
    r"[+-]\d+\.\d+|\bcentipawns?\b|\b(?:eval|evaluation)\b|\baccording to the engine\b|"
    r"\bthe engine\b|\bstockfish\b|\btools?\b|\bdepth \d+\b|\*\*",
    re.I,
)
# Research narration that must never reach the student ("I have everything I
# need", "let me check…") — the agent talks to itself between tool calls and
# sometimes lets a transition sentence slip into the final prose.
_META_TALK = re.compile(
    r"\bI have everything I need\b|\blet me (?:check|look|verify|dig|investigate|analy[sz]e)\b|"
    r"\bI(?:'ve| have) (?:now )?(?:checked|verified|confirmed)\b|\bI ran\b|\bI tested\b|"
    r"\bnow I can (?:see|confirm)\b|\bmy (?:research|investigation)\b",
    re.I,
)
_SIDE_WINNING = re.compile(
    r"\b(white|black)\s+(?:is|stands?)\s+(?:now\s+)?(?:completely\s+|totally\s+)?winning\b", re.I
)
_MATE_IN_N = re.compile(r"\bmate\s+in\s+(?:one|two|three|four|five|\d+)\b", re.I)


@dataclass
class GroundingReport:
    ok: bool
    violations: list[str] = field(default_factory=list)


def _is_bare_square(token: str) -> bool:
    return bool(re.fullmatch(r"[a-h][1-8]", token))


def _clean(token: str) -> str:
    return token.replace("0-0-0", "O-O-O").replace("0-0", "O-O").rstrip("+#")


def _try_replay(fen: str, sans: list[str]) -> Optional[chess.Board]:
    """Replay ``sans`` from ``fen``; the resulting board, or None if illegal."""
    try:
        board = chess.Board(fen)
    except ValueError:
        return None
    for san in sans:
        try:
            board.push_san(san)
        except ValueError:
            return None
    return board


def _extract_sequences(text: str) -> list[list[str]]:
    """SAN runs per sentence: tokens separated only by spaces / move numbers.

    A comma, "or", parentheses etc. break the run — those are alternatives being
    listed, not a line being played out.
    """
    sequences: list[list[str]] = []
    # Strip move numbers first so "1. e4 e5 2. Nf3" survives sentence splitting.
    text = _MOVE_NUMBER.sub(" ", text)
    for sentence in re.split(r"(?<=[.!?:;])\s+|\n", text):
        run: list[str] = []
        pos = 0
        for match in _SAN_TOKEN.finditer(sentence):
            between = sentence[pos:match.start()] if run else ""
            if run and between.strip() != "":
                sequences.append(run)
                run = []
            run.append(match.group(0))
            pos = match.end()
        if run:
            sequences.append(run)
    return sequences


def check_answer(
    text: str,
    anchors: list[str],
    known_sans: set[str],
    mate_ok: bool,
    final_eval_cp_white: Optional[int] = None,
) -> GroundingReport:
    """Check the coach's answer against the agent's research.

    ``anchors`` — FENs of every position the tools visited (in visit order).
    ``known_sans`` — every SAN any tool surfaced (check suffixes stripped).
    ``mate_ok`` — whether any tool reported a forced-mate score.
    ``final_eval_cp_white`` — White-POV cp of the position under discussion, for
    the "X is winning" sanity check (None disables it).
    """
    violations: list[str] = []
    cited_mate_line = False

    for seq in _extract_sequences(text):
        sans = [_clean(t) for t in seq]
        if len(sans) == 1:
            token = sans[0]
            if _is_bare_square(seq[0].rstrip("+#")):
                continue  # "the knight on f5" — a square, not necessarily a move
            replayed = [b for b in (_try_replay(fen, [token]) for fen in anchors) if b]
            if any(b.is_checkmate() for b in replayed):
                cited_mate_line = True
            if token in known_sans or replayed:
                continue
            violations.append(
                f"You mention the move {seq[0]}, but it is not legal in any position "
                f"you analysed and no tool reported it. Either verify it with a tool "
                f"or remove it."
            )
            continue

        # A multi-move line must replay from some position the agent visited.
        boards = [b for b in (_try_replay(fen, sans) for fen in anchors) if b is not None]
        if not boards:
            violations.append(
                f"The line \"{' '.join(seq)}\" does not play out legally from any "
                f"position you analysed. Re-check it with play_line and fix or drop it."
            )
        elif any(b.is_checkmate() for b in boards):
            cited_mate_line = True

    if _MATE_TALK.search(text) and not (mate_ok or cited_mate_line):
        violations.append(
            "You talk about mate, but no tool reported a forced mate and no line you "
            "cite ends in checkmate. Remove the mate claim or verify it."
        )

    if _ENGINE_SPEAK.search(text):
        violations.append(
            "Style: never mention the engine, evaluations, numbers like +2.3, "
            "centipawns, or your tools. Describe what happens on the board instead."
        )

    meta = _META_TALK.search(text)
    if meta:
        violations.append(
            f'Style: "{meta.group(0)}" is research narration — the student must only '
            "see coaching prose. Delete every sentence about your own process and "
            "start straight at the chess."
        )

    if final_eval_cp_white is not None and abs(final_eval_cp_white) >= 150:
        favoured = "white" if final_eval_cp_white > 0 else "black"
        for match in _SIDE_WINNING.finditer(text):
            if match.group(1).lower() != favoured:
                violations.append(
                    f"You say {match.group(1)} is winning, but the position under "
                    f"discussion favours {favoured}. Fix the assessment."
                )

    if _MATE_IN_N.search(text) and not mate_ok:
        violations.append(
            "You claim a mate-in-N, but no tool reported a forced mate. Remove or verify it."
        )

    return GroundingReport(ok=not violations, violations=violations)
