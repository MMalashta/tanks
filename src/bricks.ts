import { BRICK_PIECE } from './config';
import { toLane } from './grid';
import { isHorizontal, type Direction } from './types';

export interface Point {
  x: number;
  y: number;
}

/** Centres of the four pieces of a brick tile centred at (x, y): top-left, top-right,
 *  bottom-left, bottom-right (the order of the 'brickPieces' frames q0..q3). */
export function brickPieceCenters(x: number, y: number): Point[] {
  const o = BRICK_PIECE / 2;
  return [
    { x: x - o, y: y - o },
    { x: x + o, y: y - o },
    { x: x - o, y: y + o },
    { x: x + o, y: y + o },
  ];
}

/**
 * The pieces a shell knocks out: the row of the piece it hit, two pieces wide, one on each
 * side of its lane. `hit` is the piece Phaser reported, so the shell's exact depth into the
 * brick doesn't matter; `shell` is the shell's body centre, rounded to its lane in case
 * something nudged the shooter off the lane grid.
 */
export function piecesToBreak<T extends Point>(pieces: readonly T[], hit: Point, direction: Direction, shell: Point): T[] {
  const horizontal = isHorizontal(direction);
  const lane = toLane(horizontal ? shell.y : shell.x);
  const row = horizontal ? hit.x : hit.y;
  return pieces.filter((piece) => {
    const along = horizontal ? piece.x : piece.y;
    const across = horizontal ? piece.y : piece.x;
    // Piece centres sit half a piece off the lane, so "< BRICK_PIECE" means "touches it".
    return Math.abs(along - row) < 1 && Math.abs(across - lane) < BRICK_PIECE;
  });
}
