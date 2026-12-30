// Lets Phaser run headless under jsdom.
import 'vitest-canvas-mock'; // jsdom has no 2D canvas; Phaser needs one even when headless

// jsdom never loads images, so Phaser would wait forever for its built-in textures.
// Report every image as loaded as soon as it gets a src.
Object.defineProperty(HTMLImageElement.prototype, 'src', {
  configurable: true,
  get(this: HTMLImageElement) {
    return this.getAttribute('src') ?? '';
  },
  set(this: HTMLImageElement, value: string) {
    this.setAttribute('src', value);
    setTimeout(() => this.onload?.(new Event('load')));
  },
});
