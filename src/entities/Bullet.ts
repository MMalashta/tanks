import * as Phaser from 'phaser';
import { DEPTH } from '../config';
import { DIRECTION_VECTOR, isHorizontal, type Direction } from '../types';

const SPEED = 300;

// Sprite angle for each direction (the Kenney texture points up).
const ANGLE: Record<Direction, number> = { up: 0, right: 90, down: 180, left: -90 };

export default class Bullet extends Phaser.Physics.Arcade.Sprite {
  readonly direction: Direction;

  constructor(scene: Phaser.Scene, x: number, y: number, direction: Direction) {
    super(scene, x, y, 'bullet');
    this.direction = direction;
    scene.add.existing(this);
    this.setDepth(DEPTH.TANKS);
    this.setAngle(ANGLE[direction]);
  }

  /**
   * Sets the body up and starts it moving. Call it after adding the bullet to a physics
   * group, because adding resets the body to the group's defaults.
   */
  launch(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    // The body never rotates, so a sideways shell needs its width and height swapped.
    if (isHorizontal(this.direction)) body.setSize(this.height, this.width, true);
    body.setCollideWorldBounds(true, 0, 0, true); // emits WORLD_BOUNDS when it hits the edge
    const { x, y } = DIRECTION_VECTOR[this.direction];
    body.setVelocity(x * SPEED, y * SPEED);
  }

  /** The shell's nose: where it meets whatever it hits. */
  get tip(): Phaser.Math.Vector2 {
    const { x, y } = DIRECTION_VECTOR[this.direction];
    const half = this.height / 2; // the texture's long side runs along the flight path
    return new Phaser.Math.Vector2(this.x + x * half, this.y + y * half);
  }
}
