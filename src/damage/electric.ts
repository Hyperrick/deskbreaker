import type { Point } from './surfaces';

/** Thin connected electrical scars, instead of repeated circular stamps. */
export function drawElectricScorch(
  c: CanvasRenderingContext2D,
  from: Point,
  to: Point,
) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(length / 5));
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(from.x, from.y);
  for (let i = 1; i <= steps; i++) {
    const fraction = i / steps;
    const jitter = i === steps ? 0 : (Math.random() - 0.5) * 5;
    c.lineTo(
      from.x + (to.x - from.x) * fraction + jitter,
      from.y + (to.y - from.y) * fraction - jitter,
    );
  }
  c.strokeStyle = '#29303ccc';
  c.lineWidth = 9;
  c.stroke();
  c.strokeStyle = '#080e19';
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = '#b9bbdd80';
  c.lineWidth = 1;
  c.stroke();
  c.restore();
}
