import * as Phaser from 'phaser';
import { DEPTH, TANK_SIZE, TILE_SIZE } from '../config';
import type { Direction } from '../types';

const SPEED = 100;

// Sprite angle for each facing (the Kenney texture faces down).
const ANGLE: Record<Direction, number> = { up: 180, right: -90, down: 0, left: 90 };

// On turning, the tank lines up with a half-tile grid. Multiples of 16px are both tile
// centres (one-tile corridors) and tile edges (two-tile corridors), and since walls sit
// on tile edges, rounding to this grid never pushes the tank into a wall.
const SNAP = TILE_SIZE / 2;
const snap = (value: number): number => Math.round(value / SNAP) * SNAP;
const isHorizontal = (direction: Direction): boolean => direction === 'left' || direction === 'right';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private facing: Direction = 'up';

  constructor(scene: Phaser.Scene, x: number, y: number) {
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
  }

  update(): void {
    const { left, right, up, down } = this.cursors;
    this.setVelocity(0);

    // One direction at a time: tanks don't move diagonally.
    if (left.isDown) this.move('left', -SPEED, 0);
    else if (right.isDown) this.move('right', SPEED, 0);
    else if (up.isDown) this.move('up', 0, -SPEED);
    else if (down.isDown) this.move('down', 0, SPEED);
  }

  private move(direction: Direction, vx: number, vy: number): void {
    // Turning onto the other axis: snap the coordinate across the new path, so the tank
    // slides into gaps instead of snagging on wall corners.
    if (isHorizontal(direction) !== isHorizontal(this.facing)) {
      // update() runs after this frame's physics step but before Phaser copies that step's
      // movement onto the sprite, so read the body's post-step centre and reset() to the
      // snapped point: reset also cancels the pending movement, keeping the snap exact.
      const body = this.body as Phaser.Physics.Arcade.Body;
      const x = body.position.x + body.halfWidth;
      const y = body.position.y + body.halfHeight;
      if (isHorizontal(direction)) body.reset(x, snap(y));
      else body.reset(snap(x), y);
    }
    this.facing = direction;
    this.setAngle(ANGLE[direction]);
    this.setVelocity(vx, vy);
  }
}
