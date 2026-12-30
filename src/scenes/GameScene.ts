import * as Phaser from 'phaser';
import { BRICK_PIECE, DEPTH, TANK_SIZE, TILE_SIZE, WORLD_SIZE } from '../config';
import { brickPieceCenters, piecesToBreak } from '../bricks';
import { cellCenter } from '../grid';
import { level as testLevel } from '../levels/test';
import { DIRECTION_VECTOR, TILE, type Direction, type Level, type TileType } from '../types';
import Bullet from '../entities/Bullet';
import Player from '../entities/Player';

type Sprite = Phaser.Physics.Arcade.Sprite;

/** Data the scene can be started with: `scene.start('Game', { level })`. */
export interface GameSceneData {
  level?: Level;
}

export default class GameScene extends Phaser.Scene {
  private level: Level = testLevel;
  /** Brick pieces (a quarter tile each): block tanks, broken by shells. */
  private bricks!: Phaser.Physics.Arcade.StaticGroup;
  /** Block tanks and stop shells, but don't break. */
  private steel!: Phaser.Physics.Arcade.StaticGroup;
  /** Blocks tanks only; shells fly over it. */
  private water!: Phaser.Physics.Arcade.StaticGroup;
  private bullets!: Phaser.Physics.Arcade.Group;
  private player!: Player;
  /** The player may have one shell in flight at a time. */
  private playerBullet: Bullet | null = null;

  constructor() {
    super('Game');
  }

  init(data: GameSceneData): void {
    this.level = data.level ?? testLevel;
  }

  create(): void {
    const { level } = this;
    // Show the ground texture at tile size, whatever size the image is.
    const groundSize = this.textures.get('ground').getSourceImage().width;
    this.add.tileSprite(0, 0, WORLD_SIZE, WORLD_SIZE, 'ground')
      .setOrigin(0)
      .setTileScale(TILE_SIZE / groundSize)
      .setDepth(DEPTH.GROUND);

    this.playerBullet = null; // the scene instance is reused when it restarts
    this.bricks = this.physics.add.staticGroup();
    this.steel = this.physics.add.staticGroup();
    this.water = this.physics.add.staticGroup();
    level.tiles.forEach((row, y) => {
      row.forEach((tile, x) => this.placeTile(tile, cellCenter(x), cellCenter(y)));
    });

    const { col, row } = level.playerSpawn;
    this.player = new Player(this, cellCenter(col), cellCenter(row), (x, y, dir) => this.firePlayerBullet(x, y, dir));
    this.physics.add.collider(this.player, [this.bricks, this.steel, this.water]);

    this.bullets = this.physics.add.group();
    this.physics.add.overlap(this.bullets, this.bricks, (bullet, piece) => this.onBrickHit(bullet as Bullet, piece as Sprite));
    this.physics.add.overlap(this.bullets, this.steel, (bullet) => this.explode(bullet as Bullet));
    this.physics.world.on(Phaser.Physics.Arcade.Events.WORLD_BOUNDS, (body: Phaser.Physics.Arcade.Body) => {
      if (body.gameObject instanceof Bullet) this.explode(body.gameObject);
    });
  }

  update(): void {
    this.player.update();
  }

  private placeTile(tile: TileType, x: number, y: number): void {
    switch (tile) {
      case TILE.EMPTY:
        break;
      case TILE.BRICK:
        this.addBrick(x, y);
        break;
      case TILE.STEEL:
        this.addBlock(this.steel, x, y, 'steel');
        break;
      case TILE.WATER:
        this.addBlock(this.water, x, y, 'water');
        break;
      case TILE.BUSH:
        // No physics body: tanks drive under it. Slightly oversized so neighbours overlap.
        this.add.image(x, y, 'bush').setDisplaySize(TILE_SIZE + 6, TILE_SIZE + 6).setDepth(DEPTH.COVER);
        break;
      default: {
        const unknown: never = tile;
        throw new Error(`GameScene: unhandled tile ${String(unknown)}`);
      }
    }
  }

  private addBlock(group: Phaser.Physics.Arcade.StaticGroup, x: number, y: number, texture: string): void {
    const block = group.create(x, y, texture) as Sprite;
    // The art comes in various sizes; every block fills exactly one tile.
    block.setDisplaySize(TILE_SIZE, TILE_SIZE).setDepth(DEPTH.BLOCKS).refreshBody();
  }

  /** A brick tile is four separate pieces, so shells can break it bit by bit. */
  private addBrick(x: number, y: number): void {
    brickPieceCenters(x, y).forEach((center, quarter) => {
      const piece = this.bricks.create(center.x, center.y, 'brickPieces', `q${quarter}`) as Sprite;
      piece.setDisplaySize(BRICK_PIECE, BRICK_PIECE).setDepth(DEPTH.BLOCKS).refreshBody();
    });
  }

  private firePlayerBullet(x: number, y: number, direction: Direction): void {
    if (this.playerBullet?.active) return;
    // Start at the muzzle; a tank pressed against a wall fires straight into it.
    const v = DIRECTION_VECTOR[direction];
    const muzzle = TANK_SIZE / 2;
    const bullet = new Bullet(this, x + v.x * muzzle, y + v.y * muzzle, direction);
    this.bullets.add(bullet);
    bullet.launch();
    this.playerBullet = bullet;
  }

  /** Knocks out a row of pieces (see piecesToBreak) and explodes the shell. */
  private onBrickHit(bullet: Bullet, hit: Sprite): void {
    // A shell can overlap several pieces in one step; only the first hit counts.
    if (!bullet.active) return;
    // getChildren() is the group's live list; piecesToBreak returns a new array, so
    // destroying pieces while looping over it is safe.
    const pieces = this.bricks.getChildren() as Sprite[];
    for (const piece of piecesToBreak(pieces, hit, bullet.direction, bullet.center)) piece.destroy();
    this.explode(bullet);
  }

  /** Removes the shell with a short flash at its nose. */
  private explode(bullet: Bullet): void {
    if (!bullet.active) return;
    const { x, y } = bullet.tip;
    // Physics is mid-way through its collision pass here, and destroying the shell now
    // would make it skip the next shell in the group. Switch it off now; destroy it later.
    bullet.disableBody(true, true);
    this.events.once(Phaser.Scenes.Events.POST_UPDATE, () => bullet.destroy());

    const flash = this.add.image(x, y, 'explosion').setDisplaySize(16, 16).setDepth(DEPTH.EFFECTS);
    this.tweens.add({
      targets: flash,
      scale: flash.scale * 1.6,
      alpha: 0,
      duration: 180,
      onComplete: () => flash.destroy(),
    });
  }
}
