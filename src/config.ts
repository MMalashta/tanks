export const TILE_SIZE = 32;
export const GRID_SIZE = 15;
export const WORLD_SIZE = TILE_SIZE * GRID_SIZE; // 480px

// Tanks are a bit smaller than a tile so they fit one-tile corridors.
export const TANK_SIZE = 28;

// Draw order, back to front.
export const DEPTH = {
  GROUND: 0,
  BLOCKS: 1, // walls and water
  TANKS: 2,
  COVER: 3, // bushes hide tanks
} as const;
