import { HEIGHT, WIDTH } from '../desktop/surface';
import type { Point } from './surfaces';

export function splat(c: CanvasRenderingContext2D, p: Point, color: string) {
  const x = p.x + (Math.random() - 0.5) * 35;
  const y = p.y + (Math.random() - 0.5) * 35;
  const radius = 12 + Math.random() * 13;
  c.save();
  c.fillStyle = color;
  c.globalAlpha = 0.9;
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 7; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = radius * (1.1 + Math.random());
    c.beginPath();
    c.arc(
      x + Math.cos(angle) * distance,
      y + Math.sin(angle) * distance,
      2 + Math.random() * 6,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.lineCap = 'round';
  c.lineWidth = 3 + Math.random() * 5;
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x + radius * 0.4, y + radius * 0.3);
  c.lineTo(x + radius * 0.4, y + radius * (1.5 + Math.random()));
  c.stroke();
  c.restore();
}

export function warp(
  c: CanvasRenderingContext2D,
  desktop: HTMLCanvasElement,
  p: Point,
) {
  const radius = 38;
  c.save();
  c.beginPath();
  c.arc(p.x, p.y, radius, 0, Math.PI * 2);
  c.clip();
  // Copy from the immutable source into a separate damage surface, one shifted
  // band at a time; this avoids reading and writing the same canvas.
  for (
    let y = Math.max(0, p.y - radius);
    y < Math.min(HEIGHT, p.y + radius);
    y += 5
  ) {
    const left = Math.max(0, p.x - radius);
    const right = Math.min(WIDTH, p.x + radius);
    const band = Math.min(5, HEIGHT - y);
    const offset = (Math.random() - 0.5) * 25;
    c.drawImage(
      desktop,
      (left * desktop.width) / WIDTH,
      (y * desktop.height) / HEIGHT,
      ((right - left) * desktop.width) / WIDTH,
      (band * desktop.height) / HEIGHT,
      left + offset,
      y,
      right - left,
      band,
    );
  }
  c.fillStyle = '#63eeff30';
  c.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2);
  c.restore();
  c.save();
  c.lineWidth = 3;
  c.strokeStyle = '#f6a8ffbb';
  c.beginPath();
  c.arc(p.x, p.y, radius, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = '#5af4ffe0';
  c.lineWidth = 1;
  c.beginPath();
  c.arc(p.x, p.y, radius + 3, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

export function stamp(
  c: CanvasRenderingContext2D,
  p: Point,
  text: string,
  green: boolean,
) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate((Math.random() - 0.5) * 0.25);
  c.strokeStyle = green ? '#2a926bdd' : '#d83f36dd';
  c.fillStyle = green ? '#2a926bcc' : '#d83f36cc';
  c.lineWidth = 5;
  c.strokeRect(-83, -30, 166, 60);
  c.font = 'bold 24px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 1, 148);
  c.restore();
}

export function chew(
  marks: CanvasRenderingContext2D,
  holes: CanvasRenderingContext2D,
  p: Point,
) {
  const radius = 3 + Math.random() * 4;
  for (const c of [marks, holes]) {
    c.save();
    if (c === marks) c.globalCompositeOperation = 'destination-out';
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(p.x, p.y, radius, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}
