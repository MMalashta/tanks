import * as Phaser from 'phaser';
import { DEPTH, TILE_SIZE, WORLD_SIZE } from '../config';
import { level } from '../levels/test';
import { TILE, type TileType } from '../types';
import Player from '../entities/Player';

/** Centre of a grid cell in world pixels. */
const cellCenter = (index: number): number => index * TILE_SIZE + TILE_SIZE / 2;

export default class GameScene extends Phaser.Scene {
  /** Brick and steel: block tanks (and shells, later). */
  private walls!: Phaser.Physics.Arcade.StaticGroup;
  /** Blocks tanks only; shells will fly over it. */
  private water!: Phaser.Physics.Arcade.StaticGroup;
  private player!: Player;

  constructor() {
    super('Game');
  }

  create(): void {
    // Show the ground texture at tile size, whatever size the image is.
    const groundSize = this.textures.get('ground').getSourceImage().width;
    this.add.tileSprite(0, 0, WORLD_SIZE, WORLD_SIZE, 'ground')
      .setOrigin(0)
      .setTileScale(TILE_SIZE / groundSize)
      .setDepth(DEPTH.GROUND);

    this.walls = this.physics.add.staticGroup();
    this.water = this.physics.add.staticGroup();
    level.tiles.forEach((row, y) => {
      row.forEach((tile, x) => this.placeTile(tile, cellCenter(x), cellCenter(y)));
    });

    const { col, row } = level.playerSpawn;
    this.player = new Player(this, cellCenter(col), cellCenter(row));

    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.water);
  }

  update(): void {
    this.player.update();
  }

  private placeTile(tile: TileType, x: number, y: number): void {
    switch (tile) {
      case TILE.EMPTY:
        break;
      case TILE.BRICK:
        this.addBlock(this.walls, x, y, 'brick');
        break;
      case TILE.STEEL:
        this.addBlock(this.walls, x, y, 'steel');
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
    const block = group.create(x, y, texture) as Phaser.Physics.Arcade.Sprite;
    // The art comes in various sizes; every block fills exactly one tile.
    block.setDisplaySize(TILE_SIZE, TILE_SIZE).setDepth(DEPTH.BLOCKS).refreshBody();
  }
}
