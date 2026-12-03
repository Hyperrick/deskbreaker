import atlasUrl from '../assets/flamethrower-sprites.png';

/** Shared renderer for individual frames of the transparent flame atlas. */
export class FlameSprite {
  private image = new Image();

  constructor() {
    this.image.src = atlasUrl;
  }

  draw(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    size: number,
    opacity: number,
    frame: number,
  ) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.globalAlpha = Math.max(0, opacity);
    if (this.image.complete && this.image.naturalWidth > 0) {
      const w = this.image.naturalWidth / 4;
      const h = this.image.naturalHeight / 4;
      c.drawImage(
        this.image,
        (frame % 4) * w,
        Math.floor(frame / 4) * h,
        w,
        h,
        -size / 2,
        -size / 2,
        size,
        size,
      );
    } else {
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, size / 2);
      glow.addColorStop(0, '#fff5a8');
      glow.addColorStop(0.4, '#ff9c22');
      glow.addColorStop(1, '#dd260000');
      c.fillStyle = glow;
      c.fillRect(-size / 2, -size / 2, size, size);
    }
    c.restore();
  }
}
