// Course data shape — matches the JSON scripts/courses/*.mjs generates into
// static/courses/*.json exactly. No hand-authored course JSON; this type
// exists so the app and the generator agree on the contract.

export type Side = 'white' | 'black';
export type LineResult = 'win' | 'draw';

export interface Course {
  id: string;
  title: string;
  description: string;
  lines: Line[];
}

export interface Line {
  id: string;
  name: string;
  techniqueSummary: string;
  startFen: string;
  sideToMove: Side;
  expectedResult: LineResult;
  mainLine: MainLineStep[];
  planCheckpoints: PlanCheckpoint[];
  variants: Variant[];
}

export interface PlanCheckpoint {
  id: string;
  label: string;
  order: number;
}

export interface MainLineStep {
  ply: number;
  mover: Side;
  moveSan: string;
  moveUci: string;
  fenBefore: string;
  fenAfter: string;
  coachText?: string;
  checkpointId?: string;
}

export interface Variant {
  id: string;
  fen: string;
  sideToMove: Side;
  expectedResult: LineResult;
  transform: string;
}
