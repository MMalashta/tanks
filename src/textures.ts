// Layout maths for textures made in BootScene, kept free of Phaser so it can be tested.

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Ripple dashes on the water tile: three rows of two, every other row shifted right. */
export function waterRipples(tileSize: number): Rect[] {
  const ripples: Rect[] = [];
  const half = tileSize / 2;
  for (let i = 0; i < 3; i += 1) {
    const shift = i % 2 === 0 ? 0 : tileSize / 4;
    const y = 6 + i * 10;
    ripples.push({ x: 2 + shift, y, width: 6, height: 2 });
    ripples.push({ x: 2 + half + shift, y, width: 6, height: 2 });
  }
  return ripples;
}

/** Frames q0..q3 cutting an image into quarters: top-left, top-right, bottom-left, bottom-right. */
export function quarterFrames(width: number, height: number): Rect[] {
  const w = Math.floor(width / 2);
  const h = Math.floor(height / 2);
  return [
    { x: 0, y: 0, width: w, height: h },
    { x: w, y: 0, width: w, height: h },
    { x: 0, y: h, width: w, height: h },
    { x: w, y: h, width: w, height: h },
  ];
}
