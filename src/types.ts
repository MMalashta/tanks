export type Direction = 'up' | 'down' | 'left' | 'right';

/** Unit step for each direction, in screen coordinates (y grows downwards). */
export const DIRECTION_VECTOR: Record<Direction, { readonly x: number; readonly y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const isHorizontal = (direction: Direction): boolean => direction === 'left' || direction === 'right';

export const TILE = { EMPTY: 0, BRICK: 1, STEEL: 2, WATER: 3, BUSH: 4 } as const;
export type TileType = (typeof TILE)[keyof typeof TILE];

export interface GridPosition {
  col: number;
  row: number;
}

export interface Level {
  /** tiles[row][col] */
  tiles: TileType[][];
  playerSpawn: GridPosition;
}
