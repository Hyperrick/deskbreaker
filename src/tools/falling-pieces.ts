import * as THREE from 'three';
import { HEIGHT, WIDTH } from '../desktop/surface';
import type { SawFragment } from '../damage/saw';

type Piece = {
  mesh: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>;
  started: number;
  x: number;
  y: number;
  drift: number;
  direction: number;
};

/** The removed desktop texture becomes a real 3D mesh falling behind the screen. */
export class FallingPieces {
  private texture: THREE.CanvasTexture;
  private pieces: Piece[] = [];

  constructor(
    private scene: THREE.Scene,
    desktop: HTMLCanvasElement,
  ) {
    this.texture = new THREE.CanvasTexture(desktop);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }

  drop(fragment: SawFragment, now: number) {
    const shape = new THREE.Shape();
    fragment.outline.forEach((point, i) => {
      if (i === 0) shape.moveTo(point.x, -point.y);
      else shape.lineTo(point.x, -point.y);
    });
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape);
    const positions = geometry.getAttribute('position');
    const uvs = geometry.getAttribute('uv');
    for (let i = 0; i < positions.count; i++)
      uvs.setXY(
        i,
        (fragment.point.x + positions.getX(i)) / WIDTH,
        1 - (fragment.point.y - positions.getY(i)) / HEIGHT,
      );
    uvs.needsUpdate = true;
    const material = new THREE.MeshBasicMaterial({
      map: this.texture,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    const x = fragment.point.x - WIDTH / 2;
    const y = HEIGHT / 2 - fragment.point.y;
    mesh.position.set(x, y, 90);
    this.scene.add(mesh);
    this.pieces.push({
      mesh,
      started: now,
      x,
      y,
      drift: 8 + Math.random() * 18,
      direction: Math.random() < 0.5 ? -1 : 1,
    });
    if (this.pieces.length > 32) this.remove(this.pieces.shift()!);
  }

  update(now: number) {
    for (const piece of this.pieces) {
      const progress = Math.min(1, (now - piece.started) / 1050);
      const eased = progress * progress;
      piece.mesh.rotation.set(
        eased * 1.05,
        piece.direction * eased * 0.8,
        piece.direction * eased * 0.3,
      );
      piece.mesh.position.set(
        piece.x + piece.direction * piece.drift * eased,
        piece.y - piece.drift * eased,
        90 - 260 * eased,
      );
      piece.mesh.scale.setScalar(1 - 0.84 * eased);
      piece.mesh.material.color.setScalar(1 - 0.7 * progress);
      piece.mesh.material.opacity = Math.min(1, (1 - progress) * 3);
    }
    const expired = this.pieces.filter((piece) => now - piece.started >= 1050);
    expired.forEach((piece) => this.remove(piece));
    this.pieces = this.pieces.filter((piece) => now - piece.started < 1050);
  }

  clear() {
    this.pieces.forEach((piece) => this.remove(piece));
    this.pieces = [];
  }
  private remove(piece: Piece) {
    this.scene.remove(piece.mesh);
    piece.mesh.geometry.dispose();
    piece.mesh.material.dispose();
  }
  dispose() {
    this.clear();
    this.texture.dispose();
  }
}
