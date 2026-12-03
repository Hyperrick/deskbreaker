import { WIDTH, HEIGHT } from '../desktop/surface';
import type { Point } from './surfaces';
import type { SawFragment } from './saw';

/** Persistent cut mask: enclosed screen regions can span several mouse presses. */
export class CutRegions {
  private readonly step = 4;
  private readonly width = Math.ceil(WIDTH / this.step);
  private readonly height = Math.ceil(HEIGHT / this.step);
  private mask = new Uint8Array(this.width * this.height);
  private dirty = false;

  cut(from: Point, to: Point) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const count = Math.max(1, Math.ceil(distance / 3));
    for (let i = 0; i <= count; i++) {
      const x = Math.floor(
        (from.x + ((to.x - from.x) * i) / count) / this.step,
      );
      const y = Math.floor(
        (from.y + ((to.y - from.y) * i) / count) / this.step,
      );
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy > 5) continue;
          const px = x + dx,
            py = y + dy;
          if (px >= 0 && py >= 0 && px < this.width && py < this.height) {
            const index = py * this.width + px;
            if (this.mask[index] === 0) this.mask[index] = 1;
          }
        }
    }
    this.dirty = true;
  }

  release(): SawFragment[] {
    if (!this.dirty) return [];
    this.dirty = false;
    const seen = new Uint8Array(this.mask.length);
    const queue = new Int32Array(this.mask.length);
    let head = 0,
      tail = 0;
    const visit = (index: number) => {
      if (!seen[index] && !this.mask[index]) {
        seen[index] = 1;
        queue[tail++] = index;
      }
    };
    for (let x = 0; x < this.width; x++) {
      visit(x);
      visit((this.height - 1) * this.width + x);
    }
    for (let y = 0; y < this.height; y++) {
      visit(y * this.width);
      visit(y * this.width + this.width - 1);
    }
    const flood = () => {
      while (head < tail) {
        const index = queue[head++],
          x = index % this.width;
        if (x > 0) visit(index - 1);
        if (x + 1 < this.width) visit(index + 1);
        if (index >= this.width) visit(index - this.width);
        if (index + this.width < this.mask.length) visit(index + this.width);
      }
    };
    flood();
    const fragments: SawFragment[] = [];
    for (let index = 0; index < this.mask.length; index++) {
      if (seen[index] || this.mask[index]) continue;
      head = tail = 0;
      visit(index);
      flood();
      // Ignore pinholes and narrow backtracking scratches.
      if (tail < 45) continue;
      const cells = queue.slice(0, tail);
      for (const cell of cells) this.mask[cell] = 2;
      const fragment = this.outline(cells);
      if (fragment) fragments.push(fragment);
    }
    return fragments;
  }

  private outline(cells: Int32Array): SawFragment | null {
    const edges = new Map<number, number>();
    const stride = this.width + 1;
    const member = new Set(cells);
    for (const cell of cells) {
      const x = cell % this.width,
        y = Math.floor(cell / this.width);
      const a = y * stride + x,
        b = a + 1,
        d = a + stride,
        c = d + 1;
      if (!member.has(cell - this.width)) edges.set(a, b);
      if (x === this.width - 1 || !member.has(cell + 1)) edges.set(b, c);
      if (!member.has(cell + this.width)) edges.set(c, d);
      if (x === 0 || !member.has(cell - 1)) edges.set(d, a);
    }
    let best: Point[] = [];
    while (edges.size) {
      const start = edges.keys().next().value!;
      let vertex = start;
      const points: Point[] = [];
      do {
        points.push({
          x: (vertex % stride) * this.step,
          y: Math.floor(vertex / stride) * this.step,
        });
        const next = edges.get(vertex);
        edges.delete(vertex);
        if (next === undefined) break;
        vertex = next;
      } while (vertex !== start && points.length <= this.mask.length * 4);
      if (vertex === start && points.length > best.length) best = points;
    }
    if (best.length < 3) return null;
    // Keep corners but discard collinear grid points before triangulation.
    best = best.filter((p, i, all) => {
      const a = all[(i + all.length - 1) % all.length],
        b = all[(i + 1) % all.length];
      return (p.x - a.x) * (b.y - p.y) !== (p.y - a.y) * (b.x - p.x);
    });
    const point = {
      x: best.reduce((s, p) => s + p.x, 0) / best.length,
      y: best.reduce((s, p) => s + p.y, 0) / best.length,
    };
    return {
      point,
      outline: best.map((p) => ({ x: p.x - point.x, y: p.y - point.y })),
    };
  }

  wash(point: Point, radius: number) {
    for (
      let y = Math.max(0, Math.floor((point.y - radius) / this.step));
      y < Math.min(this.height, Math.ceil((point.y + radius) / this.step));
      y++
    )
      for (
        let x = Math.max(0, Math.floor((point.x - radius) / this.step));
        x < Math.min(this.width, Math.ceil((point.x + radius) / this.step));
        x++
      )
        if (
          Math.hypot(
            (x + 0.5) * this.step - point.x,
            (y + 0.5) * this.step - point.y,
          ) < radius
        )
          this.mask[y * this.width + x] = 0;
  }
  clear() {
    this.mask.fill(0);
    this.dirty = false;
  }
}
