import { t } from '../i18n';
export let WIDTH = 1440;
export const HEIGHT = 900;
/** Choose logical width for the display while keeping circular effects round. */
export function configureWorld(width: number, height: number) {
  if (width > 0 && height > 0)
    WIDTH = Math.max(
      720,
      Math.min(3200, Math.round((HEIGHT * width) / height)),
    );
}
export function surface() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  return canvas;
}
export function context(canvas: HTMLCanvasElement, readback = false) {
  const ctx = canvas.getContext('2d', { willReadFrequently: readback });
  if (!ctx) throw new Error(t('game.canvasUnavailable'));
  return ctx;
}
export function drawInterior(c: CanvasRenderingContext2D) {
  c.fillStyle = '#102724';
  c.fillRect(0, 0, WIDTH, HEIGHT);
  c.strokeStyle = '#3d775044';
  c.lineWidth = 3;
  for (let x = 25; x < WIDTH; x += 65) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 300 + (x % 130));
    c.lineTo(x + 25, 325 + (x % 130));
    c.lineTo(x + 25, HEIGHT);
    c.stroke();
    c.fillStyle = '#9cad6170';
    c.fillRect(x - 4, 120 + (x % 400), 9, 9);
  }
}
