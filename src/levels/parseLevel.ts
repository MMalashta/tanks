import { TILE, type GridPosition, type Level, type TileType } from '../types';

// . = empty, 1 = brick, 2 = steel, ~ = water, # = bushes, P = player spawn (exactly one)
const TILE_CODES: Record<string, TileType> = {
  '.': TILE.EMPTY,
  '1': TILE.BRICK,
  '2': TILE.STEEL,
  '~': TILE.WATER,
  '#': TILE.BUSH,
  'P': TILE.EMPTY,
};

/** Builds a level from text rows, one character per tile (see TILE_CODES). */
export function parseLevel(rows: string[]): Level {
  return { tiles: parseTiles(rows), playerSpawn: findSpawn(rows) };
}

function parseTiles(rows: string[]): TileType[][] {
  return rows.map((row, y) => [...row].map((ch, x) => {
    const tile = TILE_CODES[ch];
    if (tile === undefined) {
      throw new Error(`Level: unknown tile '${ch}' at row ${y}, col ${x}`);
    }
    return tile;
  }));
}

function findSpawn(rows: string[]): GridPosition {
  const spawns = rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === 'P' ? [{ col: x, row: y }] : [])));
  const [spawn] = spawns;
  if (spawns.length !== 1 || !spawn) {
    throw new Error(`Level: expected exactly one player spawn 'P', found ${spawns.length}`);
  }
  return spawn;
}
