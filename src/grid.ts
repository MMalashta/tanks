import { TILE_SIZE } from './config';

/** Centre of a grid cell (column or row index) in world pixels. */
export const cellCenter = (index: number): number => index * TILE_SIZE + TILE_SIZE / 2;

/**
 * Tanks and shells travel on lanes every half tile. Multiples of 16px are both tile centres
 * (one-tile corridors) and tile edges (two-tile corridors), and since walls sit on tile
 * edges, rounding a tank's position to a lane never pushes it into a wall.
 */
export const LANE = TILE_SIZE / 2;

/** Nearest lane to a coordinate. */
export const toLane = (value: number): number => Math.round(value / LANE) * LANE;
