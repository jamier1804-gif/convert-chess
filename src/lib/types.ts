// src/lib/types.ts

// 1. Arrow colors used for board annotations
export type ArrowBrush = 'g' | 'r' | 'b' | 'y';

// 3. Square highlight annotation
export interface Square {
  square: string;
  brush: ArrowBrush;
  /** Full-cell teaching overlay instead of chessground's default ring. */
  fill?: boolean;
}

// 4. Board arrow annotation
export interface Arrow {
  orig: string;
  dest?: string;       // optional (square highlights have no dest)
  brush?: ArrowBrush;
}

// 5. Individual move in a drill sequence
export interface Step {
  move: string;        // SAN move (e.g. "Ba1")
  text?: string;       // Optional coach explanation
  uci?: string;        // Optional UCI move format
  auto?: boolean;      // If true, move plays automatically
  arrows?: Arrow[];
  squares?: Square[];
}

// 6. Single drill (puzzle/line)
export interface Drill {
  id: string;
  name: string;
  fen: string;
  orientation?: 'white' | 'black';
  failMessage: string;
  failSequence?: string[];
  concept: string | string[];
  steps: Step[];
  arrows?: Arrow[];
  squares?: Square[];
}

// Safe or Blunder drill — different interaction from standard Drill
export interface SobDrill {
  id: string;
  fen: string;              // position BEFORE the proposed move
  orientation: 'white' | 'black';
  proposedMove: string;     // SAN of the move being evaluated (e.g. "Ne5")
  proposedMoveUci: string;  // UCI for drawing the arrow on the board (e.g. "f3e5")
  isSafe: boolean;
  refutation?: string;      // SAN of the punishing move (only if isSafe: false)
  refutationUci?: string;   // UCI of the refutation (for validation)
  explanation: string;      // one sentence explaining why it's safe or a blunder
  patternTag: string;       // e.g. 'hangingPiece' | 'pin' | 'fork' | 'discoveredAttack'
  difficulty: number;       // Lichess puzzle rating
}

// 7. Level (collection of drills)
export interface Level {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  drills: Drill[];
}

// 8. Course (used by dashboard + trainer)
export interface Course {
  id: string;
  title: string;
  description: string;
  fen: string;
  levels?: Level[];
  totalLines?: number;
  progress?: number;
  isNew?: boolean;
  category?: string;
  comingSoon?: boolean;
  preview?: { role: string; x: number; y: number }[];
}
