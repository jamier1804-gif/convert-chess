/** One position in a graded session, as the server deals it. */
export interface SessionPosition {
  index: number;
  id: string;
  fen: string;
  sideToPlay: 'white' | 'black';
  goal: 'win' | 'draw' | 'mate' | 'promote' | 'win-pawn';
  theme: string;
  skillId: string;
}
