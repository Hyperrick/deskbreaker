import * as THREE from 'three';

/** A three-dimensional chainsaw with a moving chain around its guide bar. */
export class ChainsawModel {
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private links: THREE.InstancedMesh;
  private teeth: THREE.InstancedMesh;
  private matrix = new THREE.Object3D();
  private readonly linkCount = 40;
  private lastPhase = -1;

  constructor(private group: THREE.Group) {
    const orange = this.material('#c44c19', 0.58, 0.08);
    const orangeLight = this.material('#eb752c', 0.58, 0.08);
    const black = this.material('#202725', 0.76, 0.15);
    const rubber = this.material('#303632', 0.93, 0.03);
    const steel = this.material('#a7b1ad', 0.42, 0.7);
    const bright = this.material('#d4d8ca', 0.36, 0.65);
    const darkSteel = this.material('#4b5753', 0.55, 0.68);

    // The rounded nose sits at the cursor; the engine trails behind it.
    this.bar(23, 9, darkSteel);
    this.bar(19, 12, steel);
    this.box([3, 97, 1], [0, -74, 7], darkSteel);
    this.box([1, 89, 1], [4, -72, 7.5], bright);
    this.disk(7, 2, [0, -20, 7], darkSteel);
    this.disk(3, 2, [0, -20, 9], bright);

    const linkGeometry = this.geometry(new THREE.BoxGeometry(8, 4, 7));
    const toothGeometry = this.geometry(new THREE.BoxGeometry(3, 6, 7));
    this.links = new THREE.InstancedMesh(
      linkGeometry,
      darkSteel,
      this.linkCount,
    );
    this.teeth = new THREE.InstancedMesh(toothGeometry, bright, this.linkCount);
    group.add(this.links, this.teeth);
    this.positionChain(0);

    // Layered, beveled casings give the motor and clutch a recognisable shape.
    this.plate(
      [
        [-38, -121],
        [34, -121],
        [48, -142],
        [44, -195],
        [26, -207],
        [-37, -202],
        [-48, -179],
        [-47, -142],
      ],
      34,
      black,
    );
    this.plate(
      [
        [-34, -126],
        [29, -126],
        [42, -144],
        [39, -187],
        [27, -200],
        [-34, -196],
        [-42, -177],
        [-41, -143],
      ],
      38,
      orange,
    );
    this.plate(
      [
        [-27, -132],
        [25, -132],
        [33, -145],
        [32, -181],
        [20, -191],
        [-28, -187],
        [-34, -172],
        [-34, -147],
      ],
      42,
      orangeLight,
    );
    this.plate(
      [
        [9, -138],
        [34, -145],
        [34, -178],
        [23, -188],
        [5, -186],
      ],
      46,
      orange,
    );
    this.disk(13, 4, [18, -162, 25], darkSteel);
    this.disk(9, 3, [18, -162, 28], black);
    this.disk(3, 3, [18, -162, 30], steel);
    for (let i = 0; i < 5; i++)
      this.box([15, 2, 2], [-18, -146 - i * 6, 23], black);
    this.box([31, 5, 3], [-12, -184, 22], darkSteel);
    for (const [x, y] of [
      [-32, -138],
      [-33, -181],
      [30, -135],
      [28, -190],
    ]) {
      this.disk(2.5, 2, [x, y, 23], bright);
    }

    // The exposed side is a deeper engine housing, not another flat face.
    this.box([10, 48, 32], [39, -163, -2], black);
    this.box([4, 39, 26], [45, -163, -2], darkSteel);
    this.box([3, 29, 22], [48, -163, -2], orange);
    for (let i = 0; i < 4; i++)
      this.box([2, 2, 17], [50, -153 - i * 7, -2], black);
    this.box([12, 17, 21], [40, -137, -3], steel);
    this.box([2, 9, 14], [47, -137, -3], black);
    for (const y of [-146, -180]) {
      const bolt = this.add(new THREE.CylinderGeometry(2, 2, 2, 12), bright, [
        51,
        y,
        -2,
      ]);
      bolt.rotation.z = Math.PI / 2;
    }

    // The front wrap handle arches around the housing, the rear grip is open.
    this.rod([-47, -191, 5], [-56, -150, 5], 6, black);
    this.rod([-56, -150, 5], [-47, -121, 10], 6, black);
    this.rod([-47, -121, 10], [34, -119, 10], 6, black);
    this.rod([34, -119, 10], [44, -135, 5], 6, black);
    this.rod([34, -119, 10], [34, -119, -17], 5, black);
    this.rod([34, -119, -17], [-47, -121, -17], 5, black);
    this.rod([-45, -126, 14], [-10, -124, 14], 7, rubber);
    this.rod([-25, -198, 0], [-35, -232, 0], 7, black);
    this.rod([-35, -232, 0], [16, -236, 0], 7, black);
    this.rod([16, -236, 0], [29, -201, 0], 7, black);
    this.rod([-28, -228, 4], [9, -231, 4], 8, rubber);
    this.box([10, 16, 8], [16, -211, 5], orange);
    this.box([6, 11, 5], [8, -214, 11], black);
  }

  animate(active: boolean, reduced: boolean, now: number) {
    const phase = active && !reduced ? (now * 0.18) % this.perimeter() : 0;
    if (phase !== this.lastPhase) this.positionChain(phase);
  }

  private perimeter() {
    return 196 + 2 * Math.PI * 22;
  }

  private positionChain(phase: number) {
    const radius = 22;
    const length = this.perimeter();
    for (let i = 0; i < this.linkCount; i++) {
      let d = ((i * length) / this.linkCount + phase) % length;
      let x: number, y: number, angle: number;
      if (d < 98) {
        x = -radius;
        y = -118 + d;
        angle = Math.PI / 2;
      } else if ((d -= 98) < Math.PI * radius) {
        const a = Math.PI - d / radius;
        x = radius * Math.cos(a);
        y = -20 + radius * Math.sin(a);
        angle = a - Math.PI / 2;
      } else if ((d -= Math.PI * radius) < 98) {
        x = radius;
        y = -20 - d;
        angle = -Math.PI / 2;
      } else {
        d -= 98;
        const a = -d / radius;
        x = radius * Math.cos(a);
        y = -118 + radius * Math.sin(a);
        angle = a - Math.PI / 2;
      }
      this.matrix.position.set(x, y, 3);
      this.matrix.rotation.set(0, 0, angle);
      this.matrix.updateMatrix();
      this.links.setMatrixAt(i, this.matrix.matrix);
      // Alternating teeth project beyond the guide bar.
      this.matrix.position.set(
        x - Math.sin(angle) * 3,
        y + Math.cos(angle) * 3,
        4 + (i % 2) * 2,
      );
      this.matrix.updateMatrix();
      this.teeth.setMatrixAt(i, this.matrix.matrix);
    }
    this.links.instanceMatrix.needsUpdate = true;
    this.teeth.instanceMatrix.needsUpdate = true;
    this.lastPhase = phase;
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
  private geometry<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.push(geometry);
    return geometry;
  }
  private add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    p: [number, number, number],
  ) {
    const mesh = new THREE.Mesh(this.geometry(geometry), material);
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
  private disk(
    radius: number,
    height: number,
    p: [number, number, number],
    material: THREE.Material,
  ) {
    const mesh = this.add(
      new THREE.CylinderGeometry(radius, radius, height, 20),
      material,
      p,
    );
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }
  private bar(radius: number, depth: number, material: THREE.Material) {
    const shape = new THREE.Shape();
    shape.moveTo(-radius, -135);
    shape.lineTo(-radius, -20);
    shape.absarc(0, -20, radius, Math.PI, 0, true);
    shape.lineTo(radius, -135);
    shape.closePath();
    this.add(
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelSize: 1,
        bevelThickness: 1,
        bevelSegments: 2,
      }),
      material,
      [0, 0, -depth / 2],
    );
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
    this.add(
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelSize: 3,
        bevelThickness: 2,
        bevelSegments: 2,
      }),
      material,
      [0, 0, -depth / 2],
    );
  }
  private rod(
    from: [number, number, number],
    to: [number, number, number],
    radius: number,
    material: THREE.Material,
  ) {
    const a = new THREE.Vector3(...from),
      b = new THREE.Vector3(...to);
    const mesh = this.add(
      new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 10),
      material,
      [0, 0, 0],
    );
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      b.sub(a).normalize(),
    );
  }
  dispose() {
    this.links.dispose();
    this.teeth.dispose();
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
  }
}
