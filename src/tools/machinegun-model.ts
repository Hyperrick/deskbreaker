import * as THREE from 'three';

/** A compact toy submachine gun with a clear silhouette and a visible drum. */
export class MachineGunModel {
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private flash: THREE.Mesh;

  constructor(private group: THREE.Group) {
    const steel = this.material('#46554f', 0.58, 0.38);
    const dark = this.material('#26332f', 0.68, 0.25);
    const edge = this.material('#a4b3a2', 0.4, 0.5);
    const wood = this.material('#9a6039', 0.8, 0.05);
    const woodLight = this.material('#c18a58', 0.82, 0.02);
    const brass = this.material('#bd9959', 0.5, 0.55);

    // The muzzle is the local origin; the rest of the toy trails the cursor.
    this.cylinder(8, 26, [0, -8, 0], steel);
    this.cylinder(11, 8, [0, 5, 0], dark);
    this.cylinder(7, 2, [0, 10, 0], edge);
    this.box([27, 49, 27], [0, -45, 0], steel);
    for (let y = -64; y <= -28; y += 9) this.box([29, 3, 29], [0, y, 0], dark);

    this.plate(
      [
        [-22, -68],
        [22, -68],
        [26, -126],
        [16, -142],
        [-23, -135],
      ],
      35,
      steel,
    );
    this.box([53, 9, 39], [0, -74, 0], dark);
    this.box([38, 5, 4], [0, -93, 19], edge);
    this.box([25, 5, 4], [0, -103, 19], dark);
    this.box([13, 8, 5], [-8, -115, 20], dark);
    this.cylinder(3, 3, [-16, -82, 20], brass, true);
    this.cylinder(3, 3, [17, -126, 20], brass, true);

    // Side-mounted drum and cap make the gun readable from the top-down view.
    this.cylinder(25, 20, [25, -125, 11], dark, true);
    this.cylinder(21, 4, [25, -125, 23], steel, true);
    this.cylinder(15, 3, [25, -125, 26], edge, true);
    this.cylinder(11, 4, [25, -125, 29], dark, true);
    this.cylinder(4, 3, [25, -125, 32], brass, true);

    // Wooden grip, stock and small front/rear sights.
    this.plate(
      [
        [-20, -133],
        [-2, -138],
        [-7, -177],
        [-25, -173],
      ],
      23,
      wood,
    );
    this.box([17, 4, 25], [-15, -160, 0], woodLight);
    this.plate(
      [
        [-20, -133],
        [-32, -135],
        [-42, -183],
        [-28, -188],
        [-13, -149],
      ],
      20,
      woodLight,
    );
    this.box([15, 5, 22], [-35, -185, 0], dark);
    this.box([11, 8, 14], [0, -61, 20], dark);
    this.box([5, 10, 8], [0, -54, 20], edge);
    this.box([11, 9, 9], [0, -129, 21], dark);
    this.box([32, 5, 10], [10, -145, 0], woodLight);

    const flashShape = new THREE.Shape();
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const radius = i % 2 ? 7 : 21;
      const x = Math.cos(angle) * radius,
        y = Math.sin(angle) * radius;
      if (i === 0) flashShape.moveTo(x, y);
      else flashShape.lineTo(x, y);
    }
    flashShape.closePath();
    const flashMaterial = new THREE.MeshBasicMaterial({
      color: '#ffe68d',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    const flashGeometry = new THREE.ShapeGeometry(flashShape);
    this.materials.push(flashMaterial);
    this.geometries.push(flashGeometry);
    this.flash = new THREE.Mesh(flashGeometry, flashMaterial);
    this.flash.position.set(0, 12, 25);
    this.flash.visible = false;
    group.add(this.flash);
  }

  animate(active: boolean, reduced: boolean, now: number) {
    this.flash.visible = active && !reduced && Math.floor(now / 60) % 2 === 0;
    const scale = 0.85 + 0.15 * Math.sin(now / 25);
    this.flash.scale.setScalar(scale);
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
    p: [number, number, number],
  ) {
    this.geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...p);
    this.group.add(mesh);
    return mesh;
  }
  private box(
    size: [number, number, number],
    p: [number, number, number],
    material: THREE.Material,
  ) {
    return this.add(new THREE.BoxGeometry(...size), material, p);
  }
  private cylinder(
    radius: number,
    height: number,
    p: [number, number, number],
    material: THREE.Material,
    face = false,
  ) {
    const mesh = this.add(
      new THREE.CylinderGeometry(radius, radius, height, 12),
      material,
      p,
    );
    if (face) mesh.rotation.x = Math.PI / 2;
    return mesh;
  }
  private plate(
    points: [number, number][],
    depth: number,
    material: THREE.Material,
  ) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) =>
      i ? shape.lineTo(x, y) : shape.moveTo(x, y),
    );
    shape.closePath();
    return this.add(
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelSize: 2,
        bevelThickness: 2,
        bevelSegments: 1,
        steps: 1,
      }),
      material,
      [0, 0, -depth / 2],
    );
  }
  dispose() {
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
  }
}
