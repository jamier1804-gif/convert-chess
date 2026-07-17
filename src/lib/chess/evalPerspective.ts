export type SideToMoveCp = number & { readonly __perspective: 'side-to-move' };
export type WhitePovCp = number & { readonly __perspective: 'white' };
export type MoverPovCp = number & { readonly __perspective: 'mover' };
export type MateScore = number & { readonly __scoreKind: 'mate' };

export type ChessColor = 'white' | 'black';

export const sideToMoveCp = (score: number): SideToMoveCp => score as SideToMoveCp;
export const whitePovCp = (score: number): WhitePovCp => score as WhitePovCp;
export const moverPovCp = (score: number): MoverPovCp => score as MoverPovCp;

export function sideToMoveToWhitePov(score: SideToMoveCp, fen: string): WhitePovCp {
  return whitePovCp(fen.split(/\s+/)[1] === 'b' ? -score : score);
}

export function whitePovToMoverPov(score: WhitePovCp, moverColor: ChessColor): MoverPovCp {
  return moverPovCp(moverColor === 'black' ? -score : score);
}

export function moverPovToWhitePov(score: MoverPovCp, moverColor: ChessColor): WhitePovCp {
  return whitePovCp(moverColor === 'black' ? -score : score);
}
