// Runs the real GameScene headless, with blank textures of the real art's sizes, and lets
// a test press keys and advance the game frame by frame.
import * as Phaser from 'phaser';
import { WORLD_SIZE } from '../src/config';
import Bullet from '../src/entities/Bullet';
import Player from '../src/entities/Player';
import { parseLevel } from '../src/levels/parseLevel';
import GameScene, { type GameSceneData } from '../src/scenes/GameScene';
import { quarterFrames } from '../src/textures';

/** One frame at 60 fps: exactly one physics step. */
export const FRAME = 1000 / 60;

export type KeyName = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | 'SPACE';

type Sprite = Phaser.Physics.Arcade.Sprite;

/** Stand-in for BootScene: same texture keys and sizes, no files to load. */
class TestBootScene extends Phaser.Scene {
  // Not `data`: Phaser.Scene already has a `data` property (its DataManager).
  constructor(private readonly startData: GameSceneData, private readonly onReady: (scene: GameScene) => void) {
    super('TestBoot');
  }

  create(): void {
    const sizes: Record<string, [number, number]> = {
      tank: [42, 46], steel: [28, 28], water: [32, 32], bush: [64, 64],
      ground: [64, 64], bullet: [8, 12], explosion: [60, 60],
    };
    for (const [key, [w, h]] of Object.entries(sizes)) this.textures.createCanvas(key, w, h);

    const pieces = this.textures.createCanvas('brickPieces', 28, 28);
    if (!pieces) throw new Error('harness: could not create brickPieces');
    quarterFrames(28, 28).forEach((f, i) => pieces.add(`q${i}`, 0, f.x, f.y, f.width, f.height));

    const game = this.scene.get('Game') as GameScene;
    game.events.once(Phaser.Scenes.Events.CREATE, () => this.onReady(game));
    this.scene.start('Game', this.startData);
  }
}

export class Harness {
  private time = 0;

  constructor(readonly game: Phaser.Game, readonly scene: GameScene) {}

  /** Advances `frames` frames of `delta` ms each (a delta of 2 * FRAME runs two physics steps). */
  step(frames = 1, delta = FRAME): void {
    for (let i = 0; i < frames; i += 1) {
      this.time += delta;
      this.game.headlessStep(this.time, delta);
    }
  }

  /** Steps until `done()` is true, failing after `limit` frames. */
  stepUntil(done: () => boolean, limit = 300, delta = FRAME): void {
    for (let i = 0; i < limit; i += 1) {
      if (done()) return;
      this.step(1, delta);
    }
    throw new Error(`harness: condition not met within ${limit} frames`);
  }

  private key(name: KeyName): Phaser.Input.Keyboard.Key {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) throw new Error('harness: no keyboard');
    return keyboard.addKey(name); // returns the same Key object the Player holds
  }

  press(name: KeyName): void {
    this.key(name).onDown({ timeStamp: this.time } as KeyboardEvent);
  }

  release(name: KeyName): void {
    this.key(name).onUp({ timeStamp: this.time } as KeyboardEvent);
  }

  get player(): Player {
    const player = this.scene.children.list.find((o): o is Player => o instanceof Player);
    if (!player) throw new Error('harness: no player');
    return player;
  }

  /** Shells still in play. */
  get bullets(): Bullet[] {
    return this.scene.children.list.filter((o): o is Bullet => o instanceof Bullet && o.active);
  }

  /** Remaining brick pieces as "x,y" centres, for easy comparison. */
  get brickPieces(): string[] {
    return this.scene.children.list
      .filter((o): o is Sprite => o instanceof Phaser.Physics.Arcade.Sprite && o.texture.key === 'brickPieces')
      .map((p) => `${p.x},${p.y}`)
      .sort();
  }

  /** Steel blocks remaining. */
  get steelCount(): number {
    return this.scene.children.list.filter((o) => o instanceof Phaser.Physics.Arcade.Sprite && o.texture.key === 'steel').length;
  }

  destroy(): void {
    this.game.destroy(false);
    this.step(); // Phaser tears the game down on its next step
  }
}

/** Boots the game headless on a level given as text rows (see parseLevel for the codes). */
export async function startGame(rows: string[]): Promise<Harness> {
  const level = parseLevel(rows);
  const scene = await new Promise<GameScene>((resolve) => {
    const boot = new TestBootScene({ level }, (ready) => {
      ready.game.loop.stop(); // from here on, tests drive every frame themselves
      resolve(ready);
    });
    new Phaser.Game({
      type: Phaser.HEADLESS,
      width: WORLD_SIZE,
      height: WORLD_SIZE,
      banner: false,
      autoFocus: false, // jsdom has no window.focus() and logs "Not implemented" for it
      audio: { noAudio: true },
      physics: { default: 'arcade', arcade: { debug: false } },
      scene: [boot, GameScene],
    });
  });
  return new Harness(scene.game, scene);
}

/** A 15x15 level of empty ground with `extra` rows overlaid at the given row indices. */
export function level(spawn: { col: number; row: number }, extra: Record<number, string> = {}): string[] {
  return Array.from({ length: 15 }, (_, row) => {
    const base = extra[row] ?? '...............';
    if (row !== spawn.row) return base;
    return `${base.slice(0, spawn.col)}P${base.slice(spawn.col + 1)}`;
  });
}
