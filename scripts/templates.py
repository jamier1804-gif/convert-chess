"""
templates.py

Shared template library for blunder explanations.
Templates are selected deterministically by FEN so the same position
always gets the same wording.
"""

import hashlib

TEMPLATES: dict[str, list[str]] = {
    "fork_with_check": [
        "The {forking_piece} checks your king and attacks your {target} simultaneously — you lose the {target} getting out of check.",
        "Check — and your {target} is hanging. The {forking_piece} hits both your king and {target} at once.",
        "Nasty fork — the {forking_piece} delivers check and eyes your {target}. King moves first, {target} gets taken.",
        "The {forking_piece} checks and forks your {target}. One move, two threats — you can only answer one.",
        "Your {target} drops to a check-fork. The {forking_piece} forces the king to move and picks up the {target}.",
    ],
    "fork": [
        "The {forking_piece} forks your {target1} and {target2} — you can only save one.",
        "Fork — the {forking_piece} attacks your {target1} and {target2} at the same time. Something has to give.",
        "Two pieces attacked at once. The {forking_piece} hits your {target1} and {target2} — you walk away down material.",
        "The {forking_piece} lands on a square that attacks both your {target1} and {target2}. One of them is gone.",
        "Classic fork. The {forking_piece} threatens your {target1} and {target2} simultaneously — no way to defend both.",
    ],
    "hangingPiece": [
        "Your {piece} is left undefended — the {attacker} takes it for free.",
        "That move leaves your {piece} hanging with no defenders. The {attacker} snaps it up immediately.",
        "Your {piece} has no backup. The {attacker} walks over and picks it off without consequence.",
        "Undefended pieces drop off. Your {piece} is sitting there with no cover and the {attacker} takes it.",
        "The {piece} is a free target — no defenders, no escape. The {attacker} collects it straight away.",
    ],
    "pin": [
        "Your {piece} gets pinned to the king — it can't move without exposing the king, so the {attacker} picks it off.",
        "The {attacker} pins your {piece} to the king. Pinned pieces can't defend themselves — it gets taken for free.",
        "Pin — your {piece} is stuck. Moving it would expose your king, so the {attacker} captures it at leisure.",
        "Your {piece} is pinned to the king and can't escape. The {attacker} just takes it when ready.",
        "The {attacker} lines up a pin on your {piece}. Pinned to the king, it's a sitting duck.",
    ],
    "skewer": [
        "Your {front_piece} gets skewered — forced to move, and the {behind_piece} behind it falls.",
        "Skewer — the {attacker} hits your {front_piece} first. When it moves, your {behind_piece} gets taken.",
        "The {attacker} skewers your {front_piece} and {behind_piece}. The front piece has to run, the back piece drops.",
        "Your {front_piece} is in the line of fire — moving it exposes your {behind_piece} and the {attacker} wins it.",
        "Classic skewer. Your {front_piece} runs from the {attacker} and leaves your {behind_piece} hanging behind it.",
    ],
    "discoveredAttack": [
        "Moving that piece uncovers an attack on your {target} — it gets taken for free.",
        "The move opens a line of attack on your {target}. The {attacker} was hiding behind it the whole time.",
        "Discovered attack — shifting the piece reveals the {attacker} pointing at your {target}. Material lost.",
        "Your {target} gets hit by a discovered attack. The piece you moved was blocking the {attacker} from seeing it.",
        "Moving there uncovers the {attacker} and your {target} is suddenly in danger with no time to defend.",
    ],
    "trappedPiece": [
        "Your {piece} gets trapped with no safe squares — the opponent closes in and wins it for free.",
        "The {piece} has nowhere to go. It's surrounded and gets picked off without a fight.",
        "Trap — your {piece} is cut off from escape squares. The opponent closes the net and takes it.",
        "Your {piece} walks into a trap. No safe moves, no escape — it gets captured for nothing.",
        "The {piece} is hemmed in with no retreat. Once trapped, it's just a matter of time before it falls.",
    ],
    "deflection": [
        "Your {defender} gets deflected away from its duty — the piece it was guarding falls immediately.",
        "The {attacker} lures your {defender} away. Once deflected, the piece it was protecting is undefended.",
        "Deflection — your {defender} is forced to move, leaving your {target} without protection.",
        "The {attacker} tempts your {defender} away from its post. The {target} it was guarding drops.",
        "Your {defender} gets pulled away and the piece it was covering is suddenly hanging.",
    ],
    "overloading": [
        "Your {piece} was doing two jobs at once — defending both {target1} and {target2}. It can't handle both and something drops.",
        "The {piece} is overloaded — it's the only defender of {target1} and {target2}. Attack one and the other falls.",
        "Overloaded defender. Your {piece} can't be in two places at once — one of {target1} or {target2} gets taken.",
        "Your {piece} is stretched too thin — defending {target1} and {target2} simultaneously. One of them is going to drop.",
        "The {piece} is overworked. Force it to defend one thing and the other becomes undefended.",
    ],
    "removeTheDefender": [
        "The {attacker} eliminates your {defender} — once the guard is gone, the {target} it was protecting falls.",
        "Remove the defender, win the target. The {attacker} takes your {defender} and the {target} is suddenly unprotected.",
        "Your {defender} gets removed from the board — and the {target} it was guarding has no backup now.",
        "The {attacker} trades off your {defender}. With the guard gone, the {target} drops for free.",
        "Once the {defender} is gone the {target} is defenceless. The {attacker} removes it deliberately.",
    ],
    "intermezzo": [
        "The opponent ignores the expected reply and plays a stronger in-between move first — you lose material before you can recapture.",
        "In-between move — instead of recapturing, the opponent plays a forcing move that wins material. You're a step behind.",
        "The opponent slots in a zwischenzug — an unexpected move that changes everything before the sequence you expected.",
        "Don't recapture yet — there's a stronger move first. The opponent plays it and wins material before resuming.",
        "Intermezzo — the opponent finds a forcing in-between move that gains material before the position resolves.",
    ],
    "attraction": [
        "Your {piece} gets lured onto a losing square — the {attacker} draws it in and wins material.",
        "The {attacker} baits your {piece} to a bad square where it gets picked off.",
        "Attraction sacrifice — your {piece} is drawn into a trap and can't escape once it takes the bait.",
        "Your {piece} is tempted onto a square where it gets forked or captured immediately.",
        "The {attacker} uses a decoy to pull your {piece} out of position — then wins it.",
    ],
    "quietMove": [
        "A quiet move creates an unstoppable threat — no forcing moves, just a position your {piece} can't handle.",
        "The opponent plays a calm move that sets up a threat you can't meet. Subtle but decisive.",
        "No fireworks — just a quiet move that creates a threat your position can't answer.",
        "The opponent improves their position with a quiet move that puts your {piece} under pressure you can't relieve.",
        "A non-forcing move sets up an unstoppable plan. Sometimes the quiet moves are the most dangerous.",
    ],
    "tactical": [
        "That move walks into a tactical sequence that wins your {piece}.",
        "The position has a hidden tactic — your {piece} drops after the opponent's best reply.",
        "A forcing sequence follows that costs you your {piece}. The move looked safe but wasn't.",
        "Your {piece} gets won by force after that move — the tactics work out in the opponent's favour.",
        "That move loses material. The opponent's response wins your {piece} by force.",
    ],
}


def pick_template(pattern: str, fen: str) -> str:
    """Pick a template variation deterministically based on FEN
    so the same position always gets the same template."""
    templates = TEMPLATES.get(pattern) or TEMPLATES["tactical"]
    index = int(hashlib.md5(fen.encode()).hexdigest(), 16) % len(templates)
    return templates[index]


def fill_template(template: str, facts: dict) -> str:
    """Fill template placeholders with facts.
    Falls back gracefully if a placeholder key is missing."""
    try:
        return template.format(**facts)
    except KeyError:
        piece = facts.get("piece") or facts.get("main_piece_lost", "piece")
        return TEMPLATES["tactical"][0].format(piece=piece)
