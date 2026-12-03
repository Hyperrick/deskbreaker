import type { Point } from './surfaces';

/** A small, washable red splatter at the position of a squished termite. */
export function drawBlood(c: CanvasRenderingContext2D, p: Point) {
  c.save();
  c.fillStyle = '#d81d29';
  c.strokeStyle = '#81121bb0';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(
    p.x,
    p.y,
    6 + Math.random() * 3,
    4 + Math.random() * 2,
    Math.random() * Math.PI,
    0,
    Math.PI * 2,
  );
  c.fill();
  c.stroke();
  for (let i = 0; i < 5; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 8 + Math.random() * 13;
    c.beginPath();
    c.arc(
      p.x + Math.cos(angle) * distance,
      p.y + Math.sin(angle) * distance,
      1 + Math.random() * 2.5,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.restore();
}
