import type { Point } from './surfaces';

/** Irregular charcoal residue, painted only after a fire has burned out. */
export function drawChar(
  c: CanvasRenderingContext2D,
  point: Point,
  radius: number,
) {
  c.save();
  c.translate(point.x, point.y);
  const soot = c.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius * 1.3);
  soot.addColorStop(0, '#080909ed');
  soot.addColorStop(0.5, '#171816df');
  soot.addColorStop(0.8, '#302c29a0');
  soot.addColorStop(1, '#302c2900');
  c.fillStyle = soot;
  c.beginPath();
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI * 2) / 24;
    const distance = radius * (0.75 + Math.random() * 0.5);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
  c.fill();
  for (let i = 0; i < 28; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.sqrt(Math.random()) * radius;
    c.fillStyle = i % 4 === 0 ? '#6b615566' : '#070908b0';
    c.beginPath();
    c.ellipse(
      Math.cos(angle) * distance,
      Math.sin(angle) * distance,
      1 + Math.random() * 3,
      0.8 + Math.random() * 2,
      angle,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.restore();
}
