import * as Phaser from 'phaser';
import { TILE_SIZE } from '../config';

const KENNEY = 'assets/kenney-tanks';

// Loads the art (Kenney "Top-down Tanks Redux", CC0) and starts the game.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    // Otherwise a missing file only shows up as Phaser's "missing texture" square.
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.error(`Boot: failed to load '${file.key}' from ${String(file.url)}`);
    });

    this.load.image('tank', `${KENNEY}/tank_green.png`);
    this.load.image('brick', `${KENNEY}/crateWood.png`);
    this.load.image('steel', `${KENNEY}/crateMetal.png`);
    this.load.image('bush', `${KENNEY}/treeGreen_large.png`);
    this.load.image('ground', `${KENNEY}/tileSand1.png`);
    this.load.image('bullet', `${KENNEY}/bulletDark2.png`);
    this.load.image('explosion', `${KENNEY}/explosion3.png`);
  }

  create(): void {
    this.makeWater();
    this.addBrickPieceFrames();
    this.scene.start('Game');
  }

  // A separate 'brickPieces' texture whose frames 'q0'..'q3' (top-left, top-right,
  // bottom-left, bottom-right) cut the brick art into quarters, one per brick piece.
  // Separate so 'brick' itself still shows the whole crate by default.
  private addBrickPieceFrames(): void {
    const image = this.textures.get('brick').getSourceImage() as HTMLImageElement;
    const texture = this.textures.addImage('brickPieces', image);
    if (!texture) throw new Error('Boot: could not create the brickPieces texture');
    const { width, height } = image;
    const w = Math.floor(width / 2);
    const h = Math.floor(height / 2);
    texture.add('q0', 0, 0, 0, w, h);
    texture.add('q1', 0, w, 0, w, h);
    texture.add('q2', 0, 0, h, w, h);
    texture.add('q3', 0, w, h, w, h);
  }

  // The pack has no water tile, so it is drawn here.
  private makeWater(): void {
    const g = this.make.graphics({}, false);
    const t = TILE_SIZE;
    g.fillStyle(0x2f6fb5).fillRect(0, 0, t, t);
    g.fillStyle(0x5c9ad6);
    // Three rows of two ripples; every other row is shifted right to stagger them.
    for (let i = 0; i < 3; i += 1) {
      const shift = i % 2 === 0 ? 0 : 8;
      const y = 6 + i * 10;
      g.fillRect(2 + shift, y, 6, 2);
      g.fillRect(18 + shift, y, 6, 2);
    }
    g.generateTexture('water', t, t);
    g.destroy();
  }
}
