import type { Point } from './surfaces';

/** A bullet opens a small hole in the desktop and leaves an irregular cracked rim. */
export function drawBullet(
  marks: CanvasRenderingContext2D,
  holes: CanvasRenderingContext2D,
  p: Point,
) {
  const radius = 8 + Math.random() * 3;
  holes.save();
  holes.fillStyle = '#fff';
  holes.beginPath();
  holes.arc(p.x, p.y, radius, 0, Math.PI * 2);
  holes.fill();
  holes.restore();
  marks.save();
  marks.translate(p.x, p.y);
  marks.strokeStyle = '#e5f5e4bb';
  marks.lineWidth = 2;
  marks.beginPath();
  marks.arc(0, 0, radius + 2, 0, Math.PI * 2);
  marks.stroke();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.random() * 0.3,
      length = radius + 8 + Math.random() * 11;
    marks.beginPath();
    marks.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    marks.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
    marks.strokeStyle = '#d7eee5b0';
    marks.lineWidth = 1.5;
    marks.stroke();
  }
  marks.restore();
}
