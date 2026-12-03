import type { Point } from '../damage/surfaces';
import { phaserMuzzle } from '../tools/phaser';

// Stable random values per electrical discharge, so the arc can move between shapes.
function noise(frame: number, index: number) {
  const value = Math.sin(frame * 127.1 + index * 311.7 + 74.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
}

/** A continuously connected bolt that writhes and sprouts irregular branches. */
export function drawLightning(
  c: CanvasRenderingContext2D,
  target: Point,
  now: number,
  reduced: boolean,
) {
  const source = phaserMuzzle(target);
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  const time = reduced ? 0 : now / 85;
  const frame = Math.floor(time);
  const blend = time - frame;
  const smooth = blend * blend * (3 - 2 * blend);
  const random = (index: number) =>
    noise(frame, index) * (1 - smooth) + noise(frame + 1, index) * smooth;
  const points: Point[] = [];
  const segments = 16;
  for (let i = 0; i <= segments; i++) {
    const fraction = i / segments;
    const envelope = Math.sin(fraction * Math.PI);
    const jitter = (random(i) * 15 + random(100 + Math.floor(i / 3)) * 12)
      * envelope * (reduced ? 0.35 : 1);
    points.push({
      x: source.x + dx * fraction + nx * jitter,
      y: source.y + dy * fraction + ny * jitter,
    });
  }
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.globalCompositeOperation = 'lighter';
  const trace = (path: Point[], width: number, color: string) => {
    c.beginPath();
    path.forEach((point, i) =>
      i ? c.lineTo(point.x, point.y) : c.moveTo(point.x, point.y),
    );
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  trace(points, 20, '#783bce26');
  trace(points, 9, '#72c7ff80');
  trace(points, 4, '#9df7ff');
  trace(points, 1.6, '#ffffff');
  for (let branch = 0; branch < (reduced ? 2 : 4); branch++) {
    const index = 2 + Math.floor((noise(frame, 200 + branch) + 1) * 6);
    const root = points[index];
    const side = noise(frame, 300 + branch) > 0 ? 1 : -1;
    const reach = reduced ? 10 : 15 + (noise(frame, 400 + branch) + 1) * 12;
    const path = [root];
    for (let step = 1; step <= 3; step++) {
      const along = step / 3;
      const offset = side * reach * along + random(500 + branch * 3 + step) * 5;
      path.push({
        x: root.x + nx * offset + dx / length * reach * along * 0.55,
        y: root.y + ny * offset + dy / length * reach * along * 0.55,
      });
    }
    trace(path, 1.5, '#b8daffb0');
  }
  const glow = c.createRadialGradient(
    target.x, target.y, 0, target.x, target.y, 25,
  );
  glow.addColorStop(0, '#ffffffcc');
  glow.addColorStop(0.25, '#a5eaff80');
  glow.addColorStop(1, '#77aaff00');
  c.fillStyle = glow;
  c.fillRect(target.x - 25, target.y - 25, 50, 50);
  c.restore();
}
