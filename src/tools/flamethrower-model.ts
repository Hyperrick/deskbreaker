import * as THREE from 'three';

/** A fuel-fed torch with its nozzle at the local origin. */
export class FlamethrowerModel {
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  constructor(private group: THREE.Group) {
    const steel = this.material('#68766b', 0.55, 0.55);
    const dark = this.material('#293730', 0.75, 0.25);
    const olive = this.material('#788258', 0.8, 0.2);
    const brass = this.material('#d0a85e', 0.5, 0.6);
    const rubber = this.material('#202a24', 0.95, 0.02);

    // Nozzle and heat shield.
    this.cylinder(10, 23, [0, -8, 0], dark);
    this.cylinder(13, 7, [0, 3, 0], steel);
    this.cylinder(8, 2, [0, 7, 0], dark);
    this.cylinder(12, 43, [0, -38, 0], steel);
    for (let y = -54; y <= -24; y += 10) this.box([25, 3, 25], [0, y, 0], dark);
    this.box([5, 18, 5], [-12, -3, 5], brass);

    // Receiver, grip and top controls.
    this.box([48, 58, 32], [0, -88, 0], olive);
    this.box([52, 9, 36], [0, -63, 0], dark);
    this.box([42, 6, 4], [0, -81, 18], steel);
    this.box([22, 10, 5], [-4, -94, 19], dark);
    this.box([18, 40, 24], [-8, -135, 0], dark);
    this.box([22, 5, 26], [-8, -153, 0], steel);
    this.cylinder(4, 5, [13, -103, 20], brass, true);

    // External fuel canister and curved supply hose.
    this.cylinder(19, 63, [38, -94, 0], olive);
    this.cylinder(20, 5, [38, -65, 0], dark);
    this.cylinder(20, 5, [38, -119, 0], dark);
    this.cylinder(9, 9, [38, -58, 0], brass);
    this.box([9, 38, 4], [38, -92, 19], steel);
    const hose = new THREE.CatmullRomCurve3([
      new THREE.Vector3(38, -56, 10),
      new THREE.Vector3(51, -44, 13),
      new THREE.Vector3(44, -26, 13),
      new THREE.Vector3(13, -28, 12),
    ]);
    this.add(
      new THREE.TubeGeometry(hose, 20, 3.5, 8, false),
      rubber,
      [0, 0, 0],
    );
  }

  private material(color: string, roughness: number, metalness: number) {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
    });
    this.materials.push(material);
    return material;
  }

  private add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    point: [number, number, number],
  ) {
    this.geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...point);
    this.group.add(mesh);
    return mesh;
  }

  private box(
    size: [number, number, number],
    point: [number, number, number],
    material: THREE.Material,
  ) {
    return this.add(new THREE.BoxGeometry(...size), material, point);
  }

  private cylinder(
    radius: number,
    height: number,
    point: [number, number, number],
    material: THREE.Material,
    face = false,
  ) {
    const mesh = this.add(
      new THREE.CylinderGeometry(radius, radius, height, 16),
      material,
      point,
    );
    if (face) mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  dispose() {
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
  }
}
