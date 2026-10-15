import { describe, expect, it } from 'vitest';
import { puzzleSolverSide } from './puzzleSide';

const fenWhite = '8/8/8/4k3/8/8/3RK3/8 w - - 0 1';
const fenBlack = '8/8/8/4k3/8/8/3RK3/8 b - - 0 1';
describe('Puzzle Rush orientation', () => {
  it('flips the board after a first automated opponent move', () => {
    expect(puzzleSolverSide({ fen: fenWhite, steps: [{ move: 'Kd4', auto: true }] })).toBe('black');
    expect(puzzleSolverSide({ fen: fenBlack, steps: [{ move: 'Kd4', auto: true }] })).toBe('white');
  });
  it('respects an explicit solver orientation', () => {
    expect(puzzleSolverSide({ fen: fenBlack, orientation: 'black', steps: [{ move: 'Kd4', auto: true }] })).toBe('black');
  });
  it('otherwise uses the side whose turn it is', () => {
    expect(puzzleSolverSide({ fen: fenBlack, steps: [{ move: 'Kd4' }] })).toBe('black');
  });
});
