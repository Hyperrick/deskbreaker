import type { Point } from '../damage/surfaces';
import { FlameSprite } from './flame-sprite';

type Flame = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  scale: number;
  angle: number;
};

/** Short-lived fire particles animated from a transparent 4×4 sprite atlas. */
export class Flames {
  private flames: Flame[] = [];
  private elapsed = 0;
  private readonly max = 32;

  constructor(private sprite: FlameSprite) {}
  update(point: Point | null, active: boolean, dt: number, reduced: boolean) {
    if (reduced) {
      this.clear();
      return;
    }
    if (point && active) {
      this.elapsed += dt;
      while (this.elapsed >= 0.035) {
        this.elapsed -= 0.035;
        this.emit(point);
      }
    } else this.elapsed = 0;
    for (const flame of this.flames) {
      flame.age += dt;
      flame.x += flame.vx * dt;
      flame.y += flame.vy * dt;
    }
    this.flames = this.flames.filter((flame) => flame.age < flame.life);
  }
  private emit(point: Point) {
    const speed = 160 + Math.random() * 45;
    const angle = -0.86 + (Math.random() - 0.5) * 0.24;
    if (this.flames.length >= this.max) this.flames.shift();
    this.flames.push({
      x: point.x + 44 + (Math.random() - 0.5) * 7,
      y: point.y + 38 + (Math.random() - 0.5) * 7,
      vx: Math.sin(angle) * speed,
      vy: -Math.cos(angle) * speed,
      age: 0,
      life: 0.42 + Math.random() * 0.12,
      scale: 0.8 + Math.random() * 0.35,
      angle,
    });
  }
  draw(
    c: CanvasRenderingContext2D,
    point: Point | null,
    active: boolean,
    reduced: boolean,
  ) {
    if (reduced && active && point) {
      this.sprite.draw(c, point.x + 18, point.y + 16, -0.86, 76, 0.85, 6);
      return;
    }
    for (const flame of this.flames) {
      const progress = flame.age / flame.life;
      const opacity = Math.min(1, progress * 8, (1 - progress) * 3) * 0.75;
      const size = (44 + progress * 38) * flame.scale;
      this.sprite.draw(
        c,
        flame.x,
        flame.y,
        flame.angle,
        size,
        opacity,
        Math.min(15, Math.floor(progress * 16)),
      );
    }
  }
  clear() {
    this.flames = [];
    this.elapsed = 0;
  }
}
