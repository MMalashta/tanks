import { afterEach, describe, expect, it } from 'vitest';
import { FRAME, level, startGame, type Harness } from './harness';

let game: Harness | undefined;
afterEach(() => {
  game?.destroy();
  game = undefined;
});

// Three brick tiles in row 3, columns 6-8: 12 pieces. Their bottom row is at y 120.
const BRICKS = { 3: '......111......' };

const fire = (g: Harness): void => {
  g.press('SPACE');
  g.step();
  g.release('SPACE');
};

/** Fires once and waits until the shell is gone; returns the pieces that disappeared. */
const shoot = (g: Harness, delta = FRAME): string[] => {
  const before = g.brickPieces;
  fire(g);
  g.stepUntil(() => g.bullets.length === 0, 300, delta);
  const after = new Set(g.brickPieces);
  return before.filter((p) => !after.has(p));
};

describe('shooting bricks', () => {
  // Bug: the blast was placed from the sprite, one physics step behind the shell, so more
  // than half of all shots at a fresh brick broke nothing. Different distances and frame
  // lengths give different penetration depths at the moment of the hit.
  it.each(
    [5, 6, 7, 8, 9, 10, 11].flatMap((row) => [1, 2, 3].map((steps) => [row, steps] as const)),
  )('breaks exactly the two pieces in front from row %i with %i step(s) per frame', async (row, steps) => {
    game = await startGame(level({ col: 7, row }, BRICKS));
    expect(shoot(game, steps * FRAME)).toEqual(['232,120', '248,120']);
  });

  it('takes half of each tile when firing along the edge between them', async () => {
    game = await startGame(level({ col: 7, row: 8 }, BRICKS));
    game.press('LEFT');
    game.step(5);
    game.release('LEFT');
    game.press('UP'); // turning snaps x to the tile edge at 224
    game.step();
    game.release('UP');
    expect(game.player.x).toBe(224);
    expect(shoot(game)).toEqual(['216,120', '232,120']);
  });

  it('breaks the next row with the next shot, opening the lane', async () => {
    game = await startGame(level({ col: 7, row: 8 }, BRICKS));
    expect(shoot(game)).toEqual(['232,120', '248,120']);
    expect(shoot(game)).toEqual(['232,104', '248,104']);
    expect(game.brickPieces).toHaveLength(8);
  });

  it('allows one shell in flight at a time', async () => {
    game = await startGame(level({ col: 7, row: 12 }));
    fire(game);
    fire(game);
    expect(game.bullets).toHaveLength(1);
  });

  // Review finding: a shell that hits is switched off at once and removed after the frame.
  it('removes a shell from the scene once it hits', async () => {
    game = await startGame(level({ col: 7, row: 8 }, BRICKS));
    fire(game);
    const [bullet] = game.bullets;
    game.stepUntil(() => !bullet!.active);
    expect(bullet!.scene).toBeUndefined(); // destroyed objects lose their scene
  });
});

describe('shells and other tiles', () => {
  it('stop at steel without breaking it', async () => {
    game = await startGame(level({ col: 7, row: 8 }, { 3: '......222......' }));
    const [steelBefore] = [game.steelCount];
    fire(game);
    let highest = Infinity;
    game.stepUntil(() => {
      const [bullet] = game!.bullets;
      if (bullet) highest = Math.min(highest, bullet.y);
      return game!.bullets.length === 0;
    });
    expect(game.steelCount).toBe(steelBefore);
    expect(highest).toBeGreaterThan(4 * 32 - 16); // never got past the steel's bottom edge
  });

  it('fly over water and still hit bricks beyond it', async () => {
    game = await startGame(level({ col: 7, row: 9 }, { ...BRICKS, 6: '......~~~......' }));
    expect(shoot(game)).toEqual(['232,120', '248,120']);
  });

  it('explode at the edge of the map, and the tank can fire again', async () => {
    game = await startGame(level({ col: 7, row: 12 }));
    fire(game);
    game.stepUntil(() => game!.bullets.length === 0);
    fire(game);
    expect(game.bullets).toHaveLength(1);
  });
});
