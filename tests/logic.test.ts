import { describe, expect, it } from 'vitest';
import { brickPieceCenters, piecesToBreak, type Point } from '../src/bricks';
import { TANK_SIZE, TILE_SIZE, WORLD_SIZE } from '../src/config';
import { LANE, toLane } from '../src/grid';
import { parseLevel } from '../src/levels/parseLevel';
import { quarterFrames, waterRipples, type Rect } from '../src/textures';
import { TILE } from '../src/types';

const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('toLane', () => {
  it('rounds to the nearest half tile', () => {
    expect(toLane(240)).toBe(240);
    expect(toLane(231.7)).toBe(224);
    expect(toLane(232.1)).toBe(240);
  });

  // The guarantee grid snapping relies on: walls fill whole tiles, so as long as the snapped
  // tank touches only tile columns it already touched, snapping can't push it into a wall.
  it('never moves a tank onto a tile column it was not already touching', () => {
    const half = TANK_SIZE / 2;
    const columns = (center: number): Set<number> => {
      const first = Math.floor((center - half) / TILE_SIZE);
      const last = Math.ceil((center + half) / TILE_SIZE) - 1;
      return new Set(Array.from({ length: last - first + 1 }, (_, i) => first + i));
    };
    for (let center = half; center <= WORLD_SIZE - half; center += 0.25) {
      const before = columns(center);
      for (const col of columns(toLane(center))) expect(before, `centre ${center}`).toContain(col);
    }
  });

  it('keeps a tank inside the world at the edges', () => {
    expect(toLane(TANK_SIZE / 2)).toBeGreaterThanOrEqual(TANK_SIZE / 2);
    expect(toLane(WORLD_SIZE - TANK_SIZE / 2)).toBeLessThanOrEqual(WORLD_SIZE - TANK_SIZE / 2);
  });
});

describe('piecesToBreak', () => {
  // Two brick tiles side by side at columns 6 and 7, row 3 (centres x 208 and 240, y 112).
  const pieces: Point[] = [...brickPieceCenters(208, 112), ...brickPieceCenters(240, 112)];
  const key = (ps: Point[]): string[] => ps.map((p) => `${p.x},${p.y}`).sort();
  const bottomRowHit = { x: 232, y: 120 };

  it('breaks the two pieces across a tile-centre lane, in the row that was hit', () => {
    expect(key(piecesToBreak(pieces, bottomRowHit, 'up', { x: 240, y: 126 }))).toEqual(['232,120', '248,120']);
  });

  it('takes half of each tile when the lane runs along their shared edge', () => {
    expect(key(piecesToBreak(pieces, bottomRowHit, 'up', { x: 224, y: 126 }))).toEqual(['216,120', '232,120']);
  });

  // Review finding: a shooter nudged off the lane grid must not take out a third piece.
  it.each([-7, -3, 3, 7])('still breaks exactly two pieces when the shell is %ipx off its lane', (offset) => {
    expect(key(piecesToBreak(pieces, bottomRowHit, 'up', { x: 240 + offset, y: 126 }))).toEqual(['232,120', '248,120']);
  });

  // Review finding: the row comes from the piece that was hit, never from how deep the
  // shell had got, so it can't reach a second row (or none at all).
  it('uses the row of the piece that was hit, whatever the shell position along its path', () => {
    for (const shellY of [100, 120, 128, 140]) {
      expect(key(piecesToBreak(pieces, bottomRowHit, 'up', { x: 240, y: shellY }))).toEqual(['232,120', '248,120']);
    }
  });

  it('works sideways too', () => {
    const hit = { x: 224 + 24, y: 104 }; // right column of the right tile, top row
    expect(key(piecesToBreak(pieces, hit, 'left', { x: 270, y: 112 }))).toEqual(['248,104', '248,120']);
  });
});

describe('brick pieces and their frames', () => {
  it('lists piece centres in the same order as the frames q0..q3', () => {
    const centres = brickPieceCenters(16, 16);
    const frames = quarterFrames(32, 32);
    centres.forEach((c, i) => {
      const f = frames[i]!;
      expect(c).toEqual({ x: f.x + f.width / 2, y: f.y + f.height / 2 });
    });
  });

  it('cuts the image into four non-overlapping quarters that cover it', () => {
    const frames = quarterFrames(28, 28);
    expect(frames.reduce((area, f) => area + f.width * f.height, 0)).toBe(28 * 28);
    frames.forEach((a, i) => frames.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)));
  });
});

describe('waterRipples', () => {
  const ripples = waterRipples(TILE_SIZE);

  it('stays inside the tile', () => {
    for (const r of ripples) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(TILE_SIZE);
      expect(r.y + r.height).toBeLessThanOrEqual(TILE_SIZE);
    }
  });

  // Review finding: the stagger never kicked in and the dashes piled up in one column.
  it('draws separate dashes, with every other row shifted', () => {
    ripples.forEach((a, i) => ripples.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)));
    const rowStarts = [...new Set(ripples.map((r) => r.y))].map((y) => Math.min(...ripples.filter((r) => r.y === y).map((r) => r.x)));
    expect(rowStarts).toHaveLength(3);
    expect(rowStarts[1]).not.toBe(rowStarts[0]);
    expect(rowStarts[2]).toBe(rowStarts[0]);
  });
});

describe('parseLevel', () => {
  it('maps tile codes and finds the spawn', () => {
    const level = parseLevel(['.12', '~#P']);
    expect(level.tiles).toEqual([[TILE.EMPTY, TILE.BRICK, TILE.STEEL], [TILE.WATER, TILE.BUSH, TILE.EMPTY]]);
    expect(level.playerSpawn).toEqual({ col: 2, row: 1 });
  });

  it('reports an unknown tile with its position', () => {
    expect(() => parseLevel(['..P', '.x.'])).toThrow("unknown tile 'x' at row 1, col 1");
  });

  it.each([[['...']], [['P.P']]])('requires exactly one spawn', (rows) => {
    expect(() => parseLevel(rows)).toThrow('exactly one player spawn');
  });
});

it('lanes are half a tile', () => {
  expect(LANE).toBe(TILE_SIZE / 2);
});
