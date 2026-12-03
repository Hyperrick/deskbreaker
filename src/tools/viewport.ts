import * as THREE from 'three';
import { HEIGHT, WIDTH } from '../desktop/surface';
import type { Point } from '../damage/surfaces';
import { ToolModels } from './models';
import { FallingPieces } from './falling-pieces';
import { PHASER_OFFSET } from './phaser';
import type { SawFragment } from '../damage/saw';
import type { Tool } from './types';

export class ToolViewport {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(
    -WIDTH / 2,
    WIDTH / 2,
    HEIGHT / 2,
    -HEIGHT / 2,
    0.1,
    2000,
  );
  private models = new ToolModels();
  private pieces: FallingPieces;
  constructor(canvas: HTMLCanvasElement, desktop: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(WIDTH, HEIGHT, false);
    this.camera.position.z = 1000;
    this.scene.add(new THREE.AmbientLight(0xffffff, 2.1));
    const light = new THREE.DirectionalLight(0xfff3cf, 3.5);
    light.position.set(-200, 400, 600);
    this.scene.add(light);
    Object.values(this.models.groups).forEach((group) => this.scene.add(group));
    this.pieces = new FallingPieces(this.scene, desktop);
  }
  render(
    point: Point | null,
    tool: Tool,
    hitAge: number,
    active: boolean,
    reduced: boolean,
  ) {
    for (const [name, group] of Object.entries(this.models.groups))
      group.visible = !!point && name === tool;
    if (point) {
      const group = this.models.groups[tool];
      group.position.set(
        point.x -
          WIDTH / 2 +
          (tool === 'phaser'
            ? PHASER_OFFSET.x
            : tool === 'machinegun' || tool === 'chainsaw'
              ? 0
              : tool === 'flamethrower'
                ? 44
                : 24),
        HEIGHT / 2 -
          point.y -
          (tool === 'phaser'
            ? PHASER_OFFSET.y
            : tool === 'chainsaw'
              ? 0
              : tool === 'machinegun'
                ? 8
                : tool === 'flamethrower'
                  ? 38
                  : 28),
        100,
      );
      if (tool === 'hammer')
        group.rotation.z =
          -0.48 + (reduced ? 0 : Math.max(0, 1 - hitAge / 230) * 1.3);
      if (tool === 'wash')
        group.rotation.z =
          -0.15 +
          (!reduced && active ? Math.sin(performance.now() / 65) * 0.1 : 0);
      if (tool === 'machinegun')
        group.rotation.z =
          0.45 +
          (!reduced && active ? Math.sin(performance.now() / 45) * 0.07 : 0);
      if (tool === 'chainsaw')
        group.rotation.z =
          -0.52 +
          (!reduced && active ? Math.sin(performance.now() / 38) * 0.035 : 0);
      if (tool === 'flamethrower')
        group.rotation.z =
          0.45 +
          (!reduced && active ? Math.sin(performance.now() / 80) * 0.025 : 0);
      if (tool === 'stamp')
        group.rotation.z =
          -0.2 + (reduced ? 0 : Math.max(0, 1 - hitAge / 230) * 0.5);
    }
    this.models.animateMachineGun(
      tool === 'machinegun' && active && !!point,
      reduced,
      performance.now(),
    );
    this.models.animateChainsaw(
      tool === 'chainsaw' && active && !!point,
      reduced,
      performance.now(),
    );
    this.pieces.update(performance.now());
    this.renderer.render(this.scene, this.camera);
  }
  dropSawFragment(fragment: SawFragment, reduced: boolean) {
    if (!reduced) this.pieces.drop(fragment, performance.now());
  }
  clearPieces() {
    this.pieces.clear();
  }
  setPaintColor(color: string) {
    this.models.setPaintColor(color);
  }
  dispose() {
    this.models.dispose();
    this.pieces.dispose();
    this.renderer.dispose();
  }
}
