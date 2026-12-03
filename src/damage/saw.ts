import type { Point } from './surfaces';
import { CutRegions } from './cut-regions';

type Cell = { lastCut: number; passes: number };
export type SawFragment = { point: Point; outline: Point[] };

/** Tracks cut depth while drawing continuous, torn screen material. */
export class SawDamage {
  private cells = new Map<string, Cell>();
  private readonly maxCells = 4096;
  private readonly cellSize = 22;
  private direction: Point = { x: 1, y: 0 };
  private regions = new CutRegions();

  beginStroke(_point: Point) {}

  endStroke(
    marks: CanvasRenderingContext2D,
    holes: CanvasRenderingContext2D,
  ): SawFragment[] {
    const fragments = this.regions.release();
    for (const fragment of fragments) {
      this.openHole(holes, fragment);
      marks.save();
      marks.globalCompositeOperation = 'destination-out';
      this.openHole(marks, fragment);
      marks.restore();
    }
    return fragments;
  }

  cancelStroke() {}

  cut(
    marks: CanvasRenderingContext2D,
    holes: CanvasRenderingContext2D,
    from: Point,
    to: Point,
    now: number,
  ): SawFragment[] {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    if (distance > 0.5)
      this.direction = {
        x: (to.x - from.x) / distance,
        y: (to.y - from.y) / distance,
      };
    this.regions.cut(from, to);
    const steps = Math.max(1, Math.ceil(distance / 9));
    const fragments: SawFragment[] = [];

    marks.save();
    marks.lineCap = 'round';
    marks.lineJoin = 'round';
    this.stroke(marks, from, to, 22, '#1b25249c');
    this.stroke(marks, from, to, 17, '#a9b8b0c8');
    this.stroke(marks, from, to, 13, '#4b5853e8');
    this.stroke(marks, from, to, 8, '#111a18');
    this.stroke(marks, from, to, 2, '#070b0a');

    for (let i = 0; i <= steps; i++) {
      const point = {
        x: from.x + ((to.x - from.x) * i) / steps,
        y: from.y + ((to.y - from.y) * i) / steps,
      };
      this.drawTornEdge(marks, point);
      const key = `${Math.floor(point.x / this.cellSize)},${Math.floor(point.y / this.cellSize)}`;
      let cell = this.cells.get(key);
      if (!cell) {
        if (this.cells.size >= this.maxCells)
          this.cells.delete(this.cells.keys().next().value!);
        cell = { lastCut: now, passes: 1 };
        this.cells.set(key, cell);
      } else if (now - cell.lastCut >= 240) {
        cell.lastCut = now;
        cell.passes++;
        if (cell.passes === 3) {
          const fragment = this.makeFragment(point);
          this.openHole(holes, fragment);
          fragments.push(fragment);
        }
      }
    }
    marks.restore();

    // Never paint a new groove over a hole that is already open.
    const x = Math.max(0, Math.floor(Math.min(from.x, to.x) - 35));
    const y = Math.max(0, Math.floor(Math.min(from.y, to.y) - 35));
    const width = Math.min(
      marks.canvas.width - x,
      Math.ceil(Math.max(from.x, to.x) + 35 - x),
    );
    const height = Math.min(
      marks.canvas.height - y,
      Math.ceil(Math.max(from.y, to.y) + 35 - y),
    );
    if (width > 0 && height > 0) {
      marks.save();
      marks.globalCompositeOperation = 'destination-out';
      marks.drawImage(holes.canvas, x, y, width, height, x, y, width, height);
      marks.restore();
    }
    return fragments;
  }

  private stroke(
    c: CanvasRenderingContext2D,
    from: Point,
    to: Point,
    width: number,
    color: string,
  ) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(to.x + 0.01, to.y);
    c.stroke();
  }

  private drawTornEdge(c: CanvasRenderingContext2D, point: Point) {
    const seed =
      Math.abs(Math.sin(point.x * 12.9898 + point.y * 78.233) * 43758.5453) % 1;
    const normal = { x: -this.direction.y, y: this.direction.x };
    for (const side of [-1, 1]) {
      if ((side === -1 && seed < 0.35) || (side === 1 && seed > 0.65)) continue;
      const root = 7 + seed * 3;
      const tip = 12 + seed * 8;
      c.beginPath();
      c.moveTo(
        point.x + normal.x * root * side,
        point.y + normal.y * root * side,
      );
      c.lineTo(
        point.x + normal.x * tip * side + this.direction.x * (3 - seed * 6),
        point.y + normal.y * tip * side + this.direction.y * (3 - seed * 6),
      );
      c.lineTo(
        point.x + normal.x * root * side + this.direction.x * 5,
        point.y + normal.y * root * side + this.direction.y * 5,
      );
      c.closePath();
      c.fillStyle = '#26312fe8';
      c.fill();
      c.strokeStyle = '#d2e2d5a0';
      c.lineWidth = 1;
      c.stroke();
    }
  }

  private makeFragment(point: Point): SawFragment {
    const outline: Point[] = [];
    for (let i = 0; i < 11; i++) {
      const angle = (i * Math.PI * 2) / 11;
      const radius = 10 + Math.random() * 4;
      outline.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      });
    }
    return { point: { ...point }, outline };
  }

  private openHole(c: CanvasRenderingContext2D, fragment: SawFragment) {
    c.save();
    c.fillStyle = '#fff';
    c.beginPath();
    fragment.outline.forEach((point, i) => {
      const x = fragment.point.x + point.x,
        y = fragment.point.y + point.y;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    });
    c.closePath();
    c.fill();
    c.restore();
  }

  wash(p: Point, radius: number) {
    this.regions.wash(p, radius * 0.75);
    const reach = radius + this.cellSize * 0.75;
    const minX = Math.floor((p.x - reach) / this.cellSize);
    const maxX = Math.floor((p.x + reach) / this.cellSize);
    const minY = Math.floor((p.y - reach) / this.cellSize);
    const maxY = Math.floor((p.y + reach) / this.cellSize);
    for (let x = minX; x <= maxX; x++)
      for (let y = minY; y <= maxY; y++) {
        const cx = (x + 0.5) * this.cellSize,
          cy = (y + 0.5) * this.cellSize;
        if (Math.hypot(cx - p.x, cy - p.y) <= reach)
          this.cells.delete(`${x},${y}`);
      }
  }
  clear() {
    this.cells.clear();
    this.direction = { x: 1, y: 0 };
    this.regions.clear();
  }
}
