import * as Phaser from 'phaser';
import { DEPTH, TANK_SIZE, TILE_SIZE } from '../config';
import { isHorizontal, type Direction } from '../types';

/** Asks the scene for a shell from (x, y), the tank's centre, heading `direction`. */
export type FireHandler = (x: number, y: number, direction: Direction) => void;

const SPEED = 100;

// Sprite angle for each facing (the Kenney texture faces down).
const ANGLE: Record<Direction, number> = { up: 180, right: -90, down: 0, left: 90 };

// On turning, the tank lines up with a half-tile grid. Multiples of 16px are both tile
// centres (one-tile corridors) and tile edges (two-tile corridors), and since walls sit
// on tile edges, rounding to this grid never pushes the tank into a wall.
const SNAP = TILE_SIZE / 2;
const snap = (value: number): number => Math.round(value / SNAP) * SNAP;

export default class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly fireKey: Phaser.Input.Keyboard.Key;
  private readonly onFire: FireHandler;
  private facing: Direction = 'up';

  constructor(scene: Phaser.Scene, x: number, y: number, onFire: FireHandler) {
    super(scene, x, y, 'tank');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // The texture is 42x46: scale its longer side to TANK_SIZE and use a square body,
    // so turning never changes which gaps the tank fits through.
    const side = Math.max(this.width, this.height);
    this.setScale(TANK_SIZE / side);
    this.setBodySize(side, side, true);
    this.setDepth(DEPTH.TANKS);
    this.setAngle(ANGLE[this.facing]);
    this.setCollideWorldBounds(true);

    // Typed as nullable because the keyboard plugin can be disabled in the game config.
    const { keyboard } = scene.input;
    if (!keyboard) throw new Error('Player: keyboard input is disabled');
    this.cursors = keyboard.createCursorKeys();
    this.fireKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.onFire = onFire;
  }

  update(): void {
    const { left, right, up, down } = this.cursors;
    this.setVelocity(0);

    // One direction at a time: tanks don't move diagonally.
    if (left.isDown) this.move('left', -SPEED, 0);
    else if (right.isDown) this.move('right', SPEED, 0);
    else if (up.isDown) this.move('up', 0, -SPEED);
    else if (down.isDown) this.move('down', 0, SPEED);

    // One shot per press; the scene decides whether a shell may be fired.
    if (Phaser.Input.Keyboard.JustDown(this.fireKey)) this.onFire(this.x, this.y, this.facing);
  }

  private move(direction: Direction, vx: number, vy: number): void {
    // Turning onto the other axis: snap the coordinate across the new path, so the tank
    // slides into gaps instead of snagging on wall corners.
    if (isHorizontal(direction) !== isHorizontal(this.facing)) {
      // update() runs after this frame's physics step but before Phaser copies that step's
      // movement onto the sprite, so start from the body's post-step centre.
      const { x, y } = (this.body as Phaser.Physics.Arcade.Body).center;
      if (isHorizontal(direction)) this.placeAt(x, snap(y));
      else this.placeAt(snap(x), y);
    }
    this.facing = direction;
    this.setAngle(ANGLE[direction]);
    this.setVelocity(vx, vy);
  }

  /**
   * Moves the tank (sprite and body) to (x, y) and drops the movement Phaser would
   * otherwise still add this frame. Not body.reset(): that places the body from the
   * sprite's top-left corner, which turns with the sprite, so a rotated tank near the
   * map edge got pushed back by the world bounds and jumped about a tile.
   */
  private placeAt(x: number, y: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.setPosition(x, y);
    body.updateFromGameObject();
    body.prev.copy(body.position);
    body.prevFrame.copy(body.position);
  }
}
