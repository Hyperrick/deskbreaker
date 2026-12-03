import { HEIGHT, WIDTH } from '../desktop/surface';
import type { Point } from '../damage/surfaces';
import { distanceToStroke } from './stroke-distance';

type Termite = {
  x: number;
  y: number;
  angle: number;
  age: number;
  hunger: number;
};

/** Bounded autonomous swarm. Its holes are drawn by the damage system. */
export class Termites {
  private bugs: Termite[] = [];
  private readonly limit = 90;
  hasActive() {
    return this.bugs.length > 0;
  }

  pour(p: Point) {
    for (let i = 0; i < 28 && this.bugs.length < this.limit; i++)
      this.bugs.push({
        x: p.x + (Math.random() - 0.5) * 28,
        y: p.y + (Math.random() - 0.5) * 28,
        angle: Math.random() * Math.PI * 2,
        age: Math.random(),
        hunger: Math.random() * 0.8,
      });
  }
  hit(from: Point, to: Point, radius: number, limit = Infinity): Point[] {
    const hits: Point[] = [];
    this.bugs = this.bugs.filter((bug) => {
      if (hits.length >= limit || distanceToStroke(bug, from, to) > radius)
        return true;
      hits.push({ x: bug.x, y: bug.y });
      return false;
    });
    return hits;
  }
  wash(from: Point, to: Point) {
    this.bugs = this.bugs.filter((bug) => distanceToStroke(bug, from, to) > 78);
  }
  update(dt: number, eat: (point: Point) => void) {
    for (const bug of this.bugs) {
      bug.age += dt;
      bug.hunger -= dt;
      bug.angle += (Math.random() - 0.5) * dt * 4;
      bug.x = Math.max(
        3,
        Math.min(WIDTH - 3, bug.x + Math.cos(bug.angle) * 23 * dt),
      );
      bug.y = Math.max(
        3,
        Math.min(HEIGHT - 3, bug.y + Math.sin(bug.angle) * 23 * dt),
      );
      if (bug.x <= 3 || bug.x >= WIDTH - 3 || bug.y <= 3 || bug.y >= HEIGHT - 3)
        bug.angle += Math.PI;
      if (bug.hunger <= 0) {
        eat(bug);
        bug.hunger = 0.4 + Math.random() * 0.7;
      }
    }
    this.bugs = this.bugs.filter((bug) => bug.age < 20);
  }
  draw(c: CanvasRenderingContext2D) {
    for (const bug of this.bugs) {
      c.save();
      c.translate(bug.x, bug.y);
      c.rotate(bug.angle);
      c.strokeStyle = '#3d231b';
      c.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        c.beginPath();
        c.moveTo(i * 3, -2);
        c.lineTo(i * 4 + 2, -7);
        c.moveTo(i * 3, 2);
        c.lineTo(i * 4 + 2, 7);
        c.stroke();
      }
      c.fillStyle = '#bb783b';
      c.beginPath();
      c.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#4b2920';
      c.beginPath();
      c.arc(6, 0, 3, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
  clear() {
    this.bugs = [];
  }
}
