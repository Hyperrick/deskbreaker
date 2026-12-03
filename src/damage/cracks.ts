import type { Point } from './surfaces';

/** Crack tips describe where later impacts can extend existing marks. */
export class CrackNetwork {
  private tips: Point[] = [];
  private readonly maxTips = 256;

  strike(ctx: CanvasRenderingContext2D, impact: Point) {
    const nearest = this.tips
      .map((point, index) => ({
        index,
        distance: Math.hypot(point.x - impact.x, point.y - impact.y),
      }))
      .filter((tip) => tip.distance < 145)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3);

    // Join nearby cracks to the new impact, then extend from the previous tips.
    for (const { index } of nearest) {
      const tip = this.tips[index];
      this.line(ctx, [tip, impact]);
      const direction = Math.atan2(tip.y - impact.y, tip.x - impact.x);
      this.tips[index] = this.ray(ctx, tip, direction, 45 + Math.random() * 55);
    }
    const rays = nearest.length ? 5 : 9;
    for (let i = 0; i < rays; i++) {
      const angle = (i * Math.PI * 2) / rays + Math.random() * 0.45;
      this.tips.push(this.ray(ctx, impact, angle, 48 + Math.random() * 65));
    }
    if (this.tips.length > this.maxTips)
      this.tips.splice(0, this.tips.length - this.maxTips);
  }

  private ray(
    ctx: CanvasRenderingContext2D,
    origin: Point,
    angle: number,
    length: number,
  ): Point {
    const points = [origin];
    for (let i = 1; i <= 4; i++) {
      points.push({
        x:
          origin.x +
          (Math.cos(angle) * length * i) / 4 +
          (Math.random() - 0.5) * 12,
        y:
          origin.y +
          (Math.sin(angle) * length * i) / 4 +
          (Math.random() - 0.5) * 12,
      });
    }
    this.line(ctx, points);
    const branch = points[2];
    this.line(ctx, [
      branch,
      {
        x: branch.x + Math.cos(angle + 0.65) * 24,
        y: branch.y + Math.sin(angle + 0.65) * 24,
      },
    ]);
    return points[points.length - 1];
  }

  private line(ctx: CanvasRenderingContext2D, points: Point[]) {
    ctx.save();
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = '#112c32cc';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.translate(1, 1);
    ctx.strokeStyle = '#e7fbf3b0';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  wash(p: Point, radius: number) {
    this.tips = this.tips.filter(
      (tip) => Math.hypot(tip.x - p.x, tip.y - p.y) > radius,
    );
  }
  clear() {
    this.tips = [];
  }
}
