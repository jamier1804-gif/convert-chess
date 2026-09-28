# Rejection codes (canonical list)
The tech lead owns this file. Use these exact spellings everywhere. Don't invent codes; propose new ones in your report.

## Legality (python-chess Board.status() plus project rules)
| Code | Source | Meaning |
|---|---|---|
| OPPOSITE_SIDE_IN_CHECK | python-chess OPPOSITE_CHECK | The side not to move is in check. |
| KINGS_ADJACENT | project rule | The kings are on adjacent squares. Report it alongside OPPOSITE_SIDE_IN_CHECK. |
| TOO_MANY_CHECKERS | python-chess | The side to move is attacked by more than two pieces. |
| IMPOSSIBLE_CHECK | python-chess | A check geometry that python-chess itself rejects. |
| IMPOSSIBLE_DOUBLE_CHECK | project rule | A double check in which neither checker is a bishop, rook or queen. A double check always involves a line piece uncovered by the move, so without one it can't happen. |
| PAWNS_ON_BACKRANK | python-chess | A pawn stands on the 1st or 8th rank. |
| TOO_MANY_PAWNS | python-chess | One side has more than 8 pawns. |
| PROMOTION_BUDGET_EXCEEDED | project rule | Per side, count the pieces beyond the starting set: queens beyond 1, rooks beyond 2, knights beyond 2, light-squared bishops beyond 1 and dark-squared bishops beyond 1. That total must be no greater than 8 minus that side's pawns. |
| MISSING_KING | python-chess | A king is missing. |
| TOO_MANY_KINGS | python-chess | One side has more than one king. |
| BAD_CASTLING_RIGHTS | python-chess | Castling rights are set although the king or rook is not on its home square. |
| INVALID_EP_SQUARE | python-chess | The en passant square is inconsistent with the position. |

## Content consistency
| Code | Meaning |
|---|---|
| STM_MISMATCH | The declared side to move differs from the side to move in the FEN. |
| CHAIN_BREAK | A step's fenBefore differs from the previous position in the line. |

## Reserved for the Phase 2 pipeline
| Code | Meaning |
|---|---|
| ACCEPTED_SET_MISMATCH | The accepted moves differ from the moves that achieve the goal. |
| GOAL_SET_TOO_LARGE | More moves achieve the goal than max_goal_set_size allows. |
| ILLEGAL_SCRIPTED_MOVE | A scripted move is illegal. |
| ILLEGAL_TREE_POSITION | A position in the move tree fails legality. |
| DANGLING_ACCEPTED_MOVE | An accepted move has no continuation and no terminal state. |
| OPPONENT_REPLY_NOT_BEST | A reply is weaker than the best defence and isn't tagged instructive. |
| CONCEPT_NOT_PRESENT | The concept tag isn't supported by its predicate. |
| TEXT_CLAIM_FALSE | The text contradicts the board or the oracle. |
| UNIQUENESS_CLAIM_FALSE | The text says "only", "forced" or "must" when more than one move is accepted. |
| ARROW_UNJUSTIFIED | An arrow starts on an empty square or isn't backed by a claim or tree move. |
| HIGHLIGHT_UNREFERENCED | A highlighted square isn't referenced by any text or claim. |
