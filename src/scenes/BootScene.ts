import * as Phaser from 'phaser';
import { TILE_SIZE } from '../config';

const KENNEY = 'assets/kenney-tanks';

// Loads the art (Kenney "Top-down Tanks Redux", CC0) and starts the game.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.image('tank', `${KENNEY}/tank_green.png`);
    this.load.image('brick', `${KENNEY}/crateWood.png`);
    this.load.image('steel', `${KENNEY}/crateMetal.png`);
    this.load.image('bush', `${KENNEY}/treeGreen_large.png`);
    this.load.image('ground', `${KENNEY}/tileSand1.png`);
  }

  create(): void {
    this.makeWater();
    this.scene.start('Game');
  }

  // The pack has no water tile, so it is drawn here.
  private makeWater(): void {
    const g = this.make.graphics({}, false);
    const t = TILE_SIZE;
    g.fillStyle(0x2f6fb5).fillRect(0, 0, t, t);
    g.fillStyle(0x5c9ad6);
    for (let y = 6; y < t; y += 10) {
      const shift = (y / 10) % 2 === 0 ? 0 : 8; // stagger the ripples
      g.fillRect(4 + shift, y, 8, 2);
      g.fillRect(20 - shift, y + 4, 8, 2);
    }
    g.generateTexture('water', t, t);
    g.destroy();
  }
}
