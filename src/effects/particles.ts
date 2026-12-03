import type { Point } from '../damage/surfaces';
import { HEIGHT, WIDTH } from '../desktop/surface';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rotation: number;
  spin: number;
  kind: 'shard' | 'foam' | 'spark' | 'casing' | 'sawdust';
};
/** Short-lived visual effects, separate from the permanent damage masks. */
export class Particles {
  private particles: Particle[] = [];
  private lastFoam = 0;
  private lastSaw = 0;
  private readonly max = 240;
  constructor(private canvas: HTMLCanvasElement) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
  }
  shatter(point: Point) {
    for (let i = 0; i < 25; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 75 + Math.random() * 220;
      this.add({
        x: point.x,
        y: point.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        life: 0.6 + Math.random() * 0.55,
        maxLife: 1.15,
        size: 6 + Math.random() * 12,
        rotation: angle,
        spin: (Math.random() - 0.5) * 11,
        kind: 'shard',
      });
    }
  }
  foam(point: Point, now: number) {
    if (now - this.lastFoam < 50) return;
    this.lastFoam = now;
    for (let i = 0; i < 3; i++)
      this.add({
        x: point.x + (Math.random() - 0.5) * 80,
        y: point.y + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 25,
        vy: -10 - Math.random() * 30,
        life: 0.38 + Math.random() * 0.35,
        maxLife: 0.73,
        size: 5 + Math.random() * 12,
        rotation: 0,
        spin: 0,
        kind: 'foam',
      });
  }
  gun(point: Point) {
    for (let i = 0; i < 4; i++) this.fly(point, 'spark');
    this.fly(point, 'casing');
  }
  saw(point: Point, now: number) {
    if (now - this.lastSaw < 80) return;
    this.lastSaw = now;
    for (let i = 0; i < 3; i++) this.fly(point, i === 0 ? 'spark' : 'sawdust');
  }
  private fly(point: Point, kind: 'spark' | 'casing' | 'sawdust') {
    const angle = Math.random() * Math.PI * 2;
    const speed =
      kind === 'spark' ? 120 + Math.random() * 140 : 40 + Math.random() * 100;
    this.add({
      x: point.x,
      y: point.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      life: kind === 'casing' ? 1.1 : 0.45 + Math.random() * 0.3,
      maxLife: kind === 'casing' ? 1.1 : 0.75,
      size: kind === 'casing' ? 8 : 3 + Math.random() * 3,
      rotation: angle,
      spin: (Math.random() - 0.5) * 12,
      kind,
    });
  }
  private add(p: Particle) {
    if (this.particles.length >= this.max) this.particles.shift();
    this.particles.push(p);
  }
  render(dt: number) {
    const c = this.canvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, WIDTH, HEIGHT);
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'foam' ? -4 : 520) * dt;
      if (p.kind === 'casing' && p.y > HEIGHT - 18 && p.vy > 0) {
        p.y = HEIGHT - 18;
        p.vy *= -0.35;
        p.vx *= 0.8;
      }
      p.rotation += p.spin * dt;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rotation);
      c.globalAlpha = Math.max(
        0,
        Math.min(1, p.life / (p.kind === 'shard' ? 0.25 : 0.35)),
      );
      if (p.kind === 'shard') {
        c.fillStyle = '#d9f5e9';
        c.strokeStyle = '#74a8a1';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(-p.size * 0.5, -p.size * 0.4);
        c.lineTo(p.size * 0.65, -p.size * 0.1);
        c.lineTo(-p.size * 0.1, p.size * 0.6);
        c.closePath();
        c.fill();
        c.stroke();
      } else if (p.kind === 'foam') {
        c.fillStyle = '#eafff5d9';
        c.strokeStyle = '#a9dad0';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(0, 0, p.size, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.2, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle =
          p.kind === 'spark'
            ? '#ffe08a'
            : p.kind === 'casing'
              ? '#d0ae63'
              : '#bf945c';
        c.fillRect(
          -p.size / 2,
          -p.size / 3,
          p.kind === 'spark' ? p.size * 2 : p.size,
          p.size * 0.65,
        );
      }
      c.restore();
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }
  clear() {
    this.particles = [];
    this.canvas.getContext('2d')?.clearRect(0, 0, WIDTH, HEIGHT);
  }
}
