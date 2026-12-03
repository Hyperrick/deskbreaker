import * as THREE from 'three';
import type { Tool } from './types';
import { MachineGunModel } from './machinegun-model';
import { FlamethrowerModel } from './flamethrower-model';
import { ChainsawModel } from './chainsaw-model';

/** Placeholder toy models, isolated from the rendering and input systems. */
export class ToolModels {
  readonly groups: Record<Tool, THREE.Group> = {
    hammer: new THREE.Group(),
    wash: new THREE.Group(),
    machinegun: new THREE.Group(),
    chainsaw: new THREE.Group(),
    flamethrower: new THREE.Group(),
    paint: new THREE.Group(),
    phaser: new THREE.Group(),
    stamp: new THREE.Group(),
    termites: new THREE.Group(),
  };
  private materials: THREE.Material[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private paintTank?: THREE.MeshStandardMaterial;
  private machineGun: MachineGunModel;
  private flamethrower: FlamethrowerModel;
  private chainsaw: ChainsawModel;
  constructor() {
    const {
      hammer,
      wash,
      machinegun,
      chainsaw,
      flamethrower,
      paint,
      phaser,
      stamp,
      termites,
    } = this.groups;
    this.box(hammer, [23, 135, 24], [0, -57, 0], '#b96a36');
    this.box(hammer, [28, 51, 29], [0, -104, 0], '#4b514b');
    this.box(hammer, [102, 43, 43], [0, 24, 0], '#9aa8a3');
    this.box(hammer, [24, 51, 50], [-48, 24, 0], '#dde2d4');
    hammer.rotation.set(0.25, -0.3, -0.48);
    this.box(wash, [112, 32, 55], [0, 0, 0], '#e5c457');
    this.box(wash, [115, 10, 58], [0, -18, 0], '#4b896b');
    this.box(wash, [38, 28, 25], [0, 28, 0], '#eee4ba');
    wash.rotation.set(0.3, -0.15, -0.15);
    this.machineGun = new MachineGunModel(machinegun);
    machinegun.rotation.set(0.12, -0.12, 0.45);
    this.chainsaw = new ChainsawModel(chainsaw);
    chainsaw.rotation.set(0.43, -0.72, -0.52);
    this.flamethrower = new FlamethrowerModel(flamethrower);
    flamethrower.rotation.set(0.12, -0.12, 0.45);
    this.box(paint, [66, 70, 38], [0, -28, 0], '#50a7ad');
    this.box(paint, [24, 67, 23], [0, 38, 0], '#e5cf67');
    this.box(paint, [34, 13, 28], [0, 70, 0], '#f1ebd0');
    const tank = this.box(paint, [40, 46, 33], [30, -42, 9], '#f25f67');
    this.paintTank = tank.material as THREE.MeshStandardMaterial;
    this.box(paint, [22, 38, 22], [-10, -80, 0], '#385d64');
    paint.rotation.set(0.2, -0.2, -0.45);
    this.box(phaser, [55, 78, 32], [0, -20, 0], '#6a719a');
    this.box(phaser, [22, 60, 23], [0, 45, 0], '#b2d8d8');
    this.cylinder(phaser, 20, 9, [0, 68, 0], '#77eaff');
    this.box(phaser, [23, 45, 22], [-5, -80, 0], '#543f63');
    this.box(phaser, [80, 12, 12], [0, 11, 0], '#d6a4e8');
    phaser.children.forEach((part) => (part.position.y -= 68));
    phaser.rotation.set(0.2, -0.2, -0.42);
    this.box(stamp, [100, 25, 50], [0, 5, 0], '#9e4939');
    this.box(stamp, [75, 18, 40], [0, 25, 0], '#cba775');
    this.box(stamp, [24, 65, 24], [0, 62, 0], '#ae7c4d');
    this.cylinder(stamp, 21, 30, [0, 99, 0], '#d1a773');
    stamp.rotation.set(0.25, -0.2, -0.2);
    this.box(termites, [65, 86, 45], [0, -20, 0], '#bd9a60');
    this.box(termites, [73, 14, 48], [0, 27, 0], '#6f6040');
    this.box(termites, [31, 13, 35], [0, 40, 0], '#d7c38e');
    this.cylinder(termites, 12, 12, [0, -18, 26], '#65422c');
    termites.rotation.set(0.2, -0.2, -0.35);
  }
  setPaintColor(color: string) {
    this.paintTank?.color.set(color);
  }
  animateMachineGun(active: boolean, reduced: boolean, now: number) {
    this.machineGun.animate(active, reduced, now);
  }
  animateChainsaw(active: boolean, reduced: boolean, now: number) {
    this.chainsaw.animate(active, reduced, now);
  }
  private box(
    group: THREE.Group,
    size: [number, number, number],
    pos: [number, number, number],
    color: string,
  ) {
    return this.add(group, new THREE.BoxGeometry(...size), pos, color);
  }
  private cylinder(
    group: THREE.Group,
    radius: number,
    depth: number,
    pos: [number, number, number],
    color: string,
  ) {
    const mesh = this.add(
      group,
      new THREE.CylinderGeometry(radius, radius, depth, 16),
      pos,
      color,
    );
    mesh.rotation.x = Math.PI / 2;
  }
  private add(
    group: THREE.Group,
    geometry: THREE.BufferGeometry,
    pos: [number, number, number],
    color: string,
  ) {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.78,
      metalness: 0.12,
    });
    this.geometries.push(geometry);
    this.materials.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...pos);
    group.add(mesh);
    return mesh;
  }
  dispose() {
    this.machineGun.dispose();
    this.flamethrower.dispose();
    this.chainsaw.dispose();
    this.materials.forEach((material) => material.dispose());
    this.geometries.forEach((geometry) => geometry.dispose());
  }
}
