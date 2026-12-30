import { afterEach, describe, expect, it } from 'vitest';
import { FRAME, level, startGame, type Harness, type KeyName } from './harness';

// Tank speed is 100 px/s, so one physics step moves it 100/60 px.
const STEP_PX = 100 / 60;

let game: Harness | undefined;
afterEach(() => {
  game?.destroy();
  game = undefined;
});

describe('turning', () => {
  // Bug: body.reset() placed the body from the sprite's rotated top-left corner, so a
  // tank turning near the bottom or right edge was shoved back by the world bounds and
  // jumped about a tile (first seen pressing left at the spawn point).
  it.each<[string, { col: number; row: number }, KeyName]>([
    ['at the bottom-centre spawn, turning left', { col: 7, row: 14 }, 'LEFT'],
    ['at the bottom-centre spawn, turning right', { col: 7, row: 14 }, 'RIGHT'],
    ['in the bottom-right corner, turning left', { col: 14, row: 14 }, 'LEFT'],
    ['by the right edge, turning left', { col: 14, row: 7 }, 'LEFT'],
    ['in the bottom-left corner, turning right', { col: 0, row: 14 }, 'RIGHT'],
  ])('does not jump when turning %s', async (_, spawn, key) => {
    game = await startGame(level(spawn));
    const startY = game.player.y;
    game.press(key);

    let last = { x: game.player.x, y: game.player.y };
    for (let frame = 0; frame < 20; frame += 1) {
      game.step();
      const { x, y } = game.player;
      expect(y, `frame ${frame}`).toBe(startY);
      expect(Math.abs(x - last.x), `frame ${frame}`).toBeLessThanOrEqual(STEP_PX + 1e-6);
      last = { x, y };
    }
    expect(Math.abs(game.player.x - game.player.body!.center.x)).toBeLessThan(1e-6);
  });

  // Bug: the snap was applied before Phaser added the frame's physics movement, so a turn
  // landed up to a few px off the lane — enough to snag in a one-tile gap.
  it.each([1, 2, 3])('lands exactly on a lane when the turn frame runs %i physics step(s)', async (steps) => {
    game = await startGame(level({ col: 7, row: 7 }));
    game.press('LEFT');
    game.step(5); // x is now off the lane grid
    expect(game.player.x % 16).not.toBe(0);

    game.release('LEFT');
    game.press('UP');
    game.step(1, steps * FRAME);
    expect(game.player.x % 16).toBe(0);

    const laneX = game.player.x;
    game.step(10);
    expect(game.player.x).toBe(laneX);
    expect(game.player.y).toBeLessThan(7 * 32 + 16);
  });

  it('slides into a one-tile gap after turning slightly off-centre', async () => {
    // Steel row 5 with a gap at column 7 (x 224..256); the tank starts 2 tiles below.
    game = await startGame(level({ col: 7, row: 7 }, { 5: '2222222.2222222' }));
    game.press('RIGHT');
    game.step(4); // ~6.7px right of the gap's centre line
    game.release('RIGHT');
    game.press('UP');
    game.step(60); // a second of driving up: through the gap
    expect(game.player.y).toBeLessThan(5 * 32);
  });
});
