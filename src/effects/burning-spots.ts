import type { Point } from '../damage/surfaces';
import { FlameSprite } from './flame-sprite';
import { distanceToStroke } from './stroke-distance';

type BurningSpot = Point & {
  age: number;
  life: number;
  size: number;
  phase: number;
};

/** Fire persists after the nozzle moves on, then leaves a washable char mark. */
export class BurningSpots {
  private spots: BurningSpot[] = [];
  private readonly limit = 128;

  constructor(
    private sprite: FlameSprite,
    private char: (point: Point, radius: number) => void,
  ) {}

  ignite(point: Point) {
    const existing = this.spots.find(
      (spot) => Math.hypot(spot.x - point.x, spot.y - point.y) < 24,
    );
    if (existing) {
      existing.age = 0;
      return;
    }
    if (this.spots.length >= this.limit) {
      const oldest = this.spots.shift()!;
      this.char(oldest, oldest.size);
    }
    this.spots.push({
      x: point.x,
      y: point.y,
      age: 0,
      life: 4.5 + Math.random(),
      size: 30 + Math.random() * 8,
      phase: Math.floor(Math.random() * 16),
    });
  }

  igniteStroke(from: Point, to: Point) {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(length / 22));
    for (let i = 0; i <= steps; i++) {
      this.ignite({
        x: from.x + ((to.x - from.x) * i) / steps,
        y: from.y + ((to.y - from.y) * i) / steps,
      });
    }
  }

  update(dt: number) {
    const remaining: BurningSpot[] = [];
    for (const spot of this.spots) {
      spot.age += dt;
      if (spot.age >= spot.life) this.char(spot, spot.size);
      else remaining.push(spot);
    }
    this.spots = remaining;
  }

  draw(c: CanvasRenderingContext2D, reduced: boolean) {
    for (const spot of this.spots) {
      const fade = reduced ? 1 : Math.min(1, (spot.life - spot.age) / 0.9);
      const frame = reduced ? 6 : (Math.floor(spot.age * 12) + spot.phase) % 16;
      const lean = reduced ? 0 : Math.sin(spot.age * 3 + spot.phase) * 0.06;
      const offset = Math.sin(spot.phase * 2.4) * spot.size * 0.18;
      c.save();
      c.globalAlpha = 0.55 * fade;
      const glow = c.createRadialGradient(
        spot.x,
        spot.y,
        0,
        spot.x,
        spot.y,
        spot.size * 1.2,
      );
      glow.addColorStop(0, '#ffae32b0');
      glow.addColorStop(0.55, '#e8451680');
      glow.addColorStop(1, '#bc190000');
      c.fillStyle = glow;
      c.fillRect(
        spot.x - spot.size * 1.2,
        spot.y - spot.size * 1.2,
        spot.size * 2.4,
        spot.size * 2.4,
      );
      c.restore();
      this.sprite.draw(
        c,
        spot.x + offset,
        spot.y - spot.size * 0.35,
        Math.PI + lean,
        spot.size * (2 + (spot.phase % 3) * 0.15),
        fade * 0.9,
        frame,
      );
      this.sprite.draw(
        c,
        spot.x - spot.size * 0.3,
        spot.y - spot.size * 0.15,
        Math.PI - lean,
        spot.size * 1.35,
        fade * 0.65,
        reduced ? 9 : (frame + 5) % 16,
      );
    }
  }

  wash(from: Point, to: Point) {
    this.spots = this.spots.filter(
      (spot) => distanceToStroke(spot, from, to) > 78,
    );
  }

  hasActive() {
    return this.spots.length > 0;
  }

  clear() {
    this.spots = [];
  }
}
