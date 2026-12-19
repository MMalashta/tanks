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

  /** Centre of the physics body. Collision callbacks run before Phaser moves the sprite
   *  to match the body, so during a hit the sprite's x/y are one step behind; this isn't. */
  get center(): Phaser.Math.Vector2 {
    return (this.body as Phaser.Physics.Arcade.Body).center;
  }

  /** The shell's nose: where it meets whatever it hits. */
  get tip(): { x: number; y: number } {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const { x, y } = DIRECTION_VECTOR[this.direction];
    return { x: body.center.x + x * body.halfWidth, y: body.center.y + y * body.halfHeight };
  }
}
