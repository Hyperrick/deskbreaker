import { CrackNetwork } from './cracks';
import { drawBullet } from './ballistics';
import { SawDamage } from './saw';
import { chew, splat, stamp } from './artwork';
import { drawElectricScorch } from './electric';
import { drawBlood } from './blood';
import { drawChar } from './char';
import {
  context,
  drawInterior,
  HEIGHT,
  surface,
  WIDTH,
} from '../desktop/surface';
export type Point = { x: number; y: number };
export class DamageSurfaces {
  readonly marks = surface();
  readonly holes = surface();
  readonly bloodMarks = surface();
  private composite = surface();
  private probe = document.createElement('canvas');
  private cracks = new CrackNetwork();
  private saw = new SawDamage();
  private hits = new Map<string, { point: Point; count: number }>();
  private dirty = true;
  private coverageDirty = true;
  private cachedCoverage = 0;
  constructor(private desktop: HTMLCanvasElement) {
    this.composite.width = desktop.width;
    this.composite.height = desktop.height;
    this.probe.width = Math.max(1, Math.round(WIDTH / 10));
    this.probe.height = 90;
  }
  strike(p: Point) {
    const key = `${Math.round(p.x / 70)},${Math.round(p.y / 70)}`;
    let hit = [...this.hits.values()].find(
      (h) => Math.hypot(h.point.x - p.x, h.point.y - p.y) < 85,
    );
    if (!hit) {
      hit = { point: p, count: 0 };
      this.hits.set(key, hit);
    }
    hit.count++;
    if (this.hits.size > 128) this.hits.delete(this.hits.keys().next().value!);
    this.cracks.strike(context(this.marks), p);
    if (hit.count >= 3) {
      const h = context(this.holes);
      h.beginPath();
      const radius = 38 + Math.min(hit.count, 7) * 5;
      for (let i = 0; i < 15; i++) {
        const angle = (i * Math.PI * 2) / 15;
        const r = radius * (0.72 + Math.random() * 0.28);
        const x = hit.point.x + Math.cos(angle) * r,
          y = hit.point.y + Math.sin(angle) * r;
        if (!i) h.moveTo(x, y);
        else h.lineTo(x, y);
      }
      h.closePath();
      h.fillStyle = '#fff';
      h.fill();
    }
    this.invalidate();
    return hit.count === 3;
  }
  bullet(p: Point) {
    drawBullet(context(this.marks), context(this.holes), p);
    this.invalidate();
  }
  cutStroke(from: Point, to: Point, now: number) {
    const fragments = this.saw.cut(
      context(this.marks),
      context(this.holes),
      from,
      to,
      now,
    );
    this.invalidate();
    return fragments;
  }
  beginSawStroke(point: Point) {
    this.saw.beginStroke(point);
  }
  endSawStroke() {
    const fragment = this.saw.endStroke(
      context(this.marks),
      context(this.holes),
    );
    if (fragment.length) this.invalidate();
    return fragment;
  }
  cancelSawStroke() {
    this.saw.cancelStroke();
  }
  burn(p: Point, radius: number) {
    drawChar(context(this.marks), p, radius);
    this.invalidate();
  }
  paint(p: Point, color: string) {
    splat(context(this.marks), p, color);
    this.invalidate();
  }
  phaseStroke(from: Point, to: Point) {
    drawElectricScorch(context(this.marks), from, to);
    this.invalidate();
  }
  stamp(p: Point, text: string, green: boolean) {
    stamp(context(this.marks), p, text, green);
    this.invalidate();
  }
  chew(p: Point) {
    chew(context(this.marks), context(this.holes), p);
    this.invalidate();
  }
  blood(p: Point) {
    drawBlood(context(this.bloodMarks), p);
    this.invalidate();
  }
  washStroke(from: Point, to: Point) {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(length / 12));
    for (let i = 0; i <= steps; i++) {
      const p = {
        x: from.x + ((to.x - from.x) * i) / steps,
        y: from.y + ((to.y - from.y) * i) / steps,
      };
      for (const canvas of [this.marks, this.holes, this.bloodMarks]) {
        const c = context(canvas);
        c.save();
        c.globalCompositeOperation = 'destination-out';
        const gradient = c.createRadialGradient(p.x, p.y, 46, p.x, p.y, 78);
        gradient.addColorStop(0, '#000');
        gradient.addColorStop(1, '#0000');
        c.fillStyle = gradient;
        c.fillRect(p.x - 79, p.y - 79, 158, 158);
        c.restore();
      }
      this.cracks.wash(p, 80);
      this.saw.wash(p, 80);
      for (const [key, hit] of this.hits)
        if (Math.hypot(hit.point.x - p.x, hit.point.y - p.y) < 78)
          this.hits.delete(key);
    }
    this.invalidate();
  }
  private invalidate() {
    this.dirty = true;
    this.coverageDirty = true;
  }
  coverage() {
    if (!this.coverageDirty) return this.cachedCoverage;
    const c = context(this.probe, true);
    const { width, height } = this.probe;
    c.clearRect(0, 0, width, height);
    c.drawImage(this.marks, 0, 0, width, height);
    c.drawImage(this.holes, 0, 0, width, height);
    c.drawImage(this.bloodMarks, 0, 0, width, height);
    const pixels = c.getImageData(0, 0, width, height).data;
    let sum = 0;
    for (let i = 3; i < pixels.length; i += 4) sum += pixels[i] / 255;
    this.cachedCoverage = sum / (width * height);
    this.coverageDirty = false;
    return this.cachedCoverage;
  }
  reset() {
    for (const canvas of [this.marks, this.holes, this.bloodMarks])
      context(canvas).clearRect(0, 0, WIDTH, HEIGHT);
    this.hits.clear();
    this.cracks.clear();
    this.saw.clear();
    this.invalidate();
  }
  render(target: CanvasRenderingContext2D) {
    if (!this.dirty) return;
    const c = context(this.composite);
    c.clearRect(0, 0, this.composite.width, this.composite.height);
    c.drawImage(this.desktop, 0, 0);
    c.globalCompositeOperation = 'destination-out';
    c.drawImage(this.holes, 0, 0, this.composite.width, this.composite.height);
    c.globalCompositeOperation = 'source-over';
    drawInterior(target);
    target.drawImage(this.composite, 0, 0, WIDTH, HEIGHT);
    target.drawImage(this.marks, 0, 0);
    target.drawImage(this.bloodMarks, 0, 0);
    this.dirty = false;
  }
  resize() {
    this.dirty = true;
  } // fixed logical coordinates survive CSS resizing
  dispose() {
    this.hits.clear();
    this.cracks.clear();
    this.saw.clear();
    // Release the private desktop pixels and large render buffers promptly.
    for (const canvas of [
      this.desktop,
      this.composite,
      this.marks,
      this.holes,
      this.bloodMarks,
      this.probe,
    ]) {
      canvas.width = 1;
      canvas.height = 1;
    }
  }
}
