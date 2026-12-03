import type { Point } from '../damage/surfaces';

export const PHASER_OFFSET = { x: 88, y: 110 };

export function phaserMuzzle(target: Point): Point {
  return { x: target.x + PHASER_OFFSET.x, y: target.y + PHASER_OFFSET.y };
}
