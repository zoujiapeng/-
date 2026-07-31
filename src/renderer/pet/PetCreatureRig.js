import * as THREE from 'three';
import { markHit, makeCapsule, createSoftShadowTexture, createFurLines, createWhisker } from './PetCreatureSupport.js';

export class RigMethods {
  createMaterials() {
    this.materials = {
      velvetDark: new THREE.MeshPhysicalMaterial({
        color: 0x24282c,
        roughness: 0.78,
        metalness: 0.02,
        sheen: 1,
        sheenColor: new THREE.Color(0x85939d),
        sheenRoughness: 0.76,
        clearcoat: 0.06,
        clearcoatRoughness: 0.68
      }),
      velvetMid: new THREE.MeshPhysicalMaterial({
        color: 0x6d7477,
        roughness: 0.84,
        metalness: 0.01,
        sheen: 0.86,
        sheenColor: new THREE.Color(0xc2c8c5),
        sheenRoughness: 0.83
      }),
      porcelain: new THREE.MeshPhysicalMaterial({
        color: 0xc2c0b8,
        roughness: 0.33,
        metalness: 0.02,
        clearcoat: 0.52,
        clearcoatRoughness: 0.28,
        iridescence: 0.08,
        iridescenceIOR: 1.25
      }),
      mask: new THREE.MeshPhysicalMaterial({
        color: 0x191d21,
        roughness: 0.42,
        metalness: 0.08,
        clearcoat: 0.32,
        clearcoatRoughness: 0.38
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: 0x050708,
        roughness: 0.06,
        metalness: 0.04,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        ior: 1.5
      }),
      iris: new THREE.MeshPhysicalMaterial({
        color: 0x9ce9ee,
        emissive: 0x4bc4cd,
        emissiveIntensity: 0.55,
        roughness: 0.13,
        metalness: 0.02,
        clearcoat: 1
      }),
      nose: new THREE.MeshPhysicalMaterial({
        color: 0x121518,
        roughness: 0.25,
        metalness: 0.04,
        clearcoat: 0.85,
        clearcoatRoughness: 0.18
      }),
      accent: new THREE.MeshPhysicalMaterial({
        color: 0x48565b,
        emissive: 0x75dce4,
        emissiveIntensity: 0.12,
        roughness: 0.48,
        metalness: 0.18,
        clearcoat: 0.4
      }),
      whisker: new THREE.MeshBasicMaterial({ color: 0xd8d9d2, transparent: true, opacity: 0.58 })
    };
  }

  createRig() {
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.body = markHit(makeCapsule(0.63, 0.72, this.materials.velvetDark, 28), 'body');
    this.body.scale.set(1.02, 1.12, 0.82);
    this.body.position.y = 0.02;
    this.bodyPivot.add(this.body);
    this.hitTargets.push(this.body);

    const chest = markHit(new THREE.Mesh(new THREE.SphereGeometry(0.52, 36, 24), this.materials.velvetMid), 'body');
    chest.scale.set(0.78, 1.12, 0.18);
    chest.position.set(0, 0.02, 0.57);
    chest.castShadow = true;
    this.bodyPivot.add(chest);
    this.hitTargets.push(chest);

    const bodyFur = createFurLines(0.65, 0.9, 0.53, 840, 0x8a5213, 0xaab1af, [0.018, 0.068]);
    bodyFur.position.y = 0.02;
    this.bodyPivot.add(bodyFur);

    this.createHead();
    this.createLimbs();
    this.createTail();

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.035, 12, 48), this.materials.accent);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.73, 0.01);
    this.bodyPivot.add(collar);
  }

  createHead() {
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 1.02, 0.03);
    this.bodyPivot.add(this.headPivot);

    this.head = markHit(new THREE.Mesh(new THREE.SphereGeometry(0.66, 48, 36), this.materials.velvetMid), 'head');
    this.head.scale.set(1.02, 0.9, 0.9);
    this.head.castShadow = true;
    this.headPivot.add(this.head);
    this.hitTargets.push(this.head);

    const headFur = createFurLines(0.67, 0.59, 0.59, 520, 0x1ca29d, 0xc4c8c3, [0.014, 0.055]);
    this.headPivot.add(headFur);

    this.leftEarPivot = new THREE.Group();
    this.leftEarPivot.position.set(-0.45, 0.43, -0.03);
    this.headPivot.add(this.leftEarPivot);
    this.rightEarPivot = new THREE.Group();
    this.rightEarPivot.position.set(0.45, 0.43, -0.03);
    this.headPivot.add(this.rightEarPivot);

    const earGeometry = new THREE.ConeGeometry(0.29, 0.5, 4, 2);
    const leftEar = markHit(new THREE.Mesh(earGeometry, this.materials.velvetDark), 'ear');
    leftEar.rotation.z = -0.22;
    leftEar.rotation.y = 0.1;
    leftEar.castShadow = true;
    this.leftEarPivot.add(leftEar);
    this.hitTargets.push(leftEar);
    const rightEar = markHit(new THREE.Mesh(earGeometry, this.materials.velvetDark), 'ear');
    rightEar.rotation.z = 0.22;
    rightEar.rotation.y = -0.1;
    rightEar.castShadow = true;
    this.rightEarPivot.add(rightEar);
    this.hitTargets.push(rightEar);

    const innerEarGeometry = new THREE.ConeGeometry(0.18, 0.31, 4, 1);
    const leftInner = new THREE.Mesh(innerEarGeometry, this.materials.porcelain);
    leftInner.scale.z = 0.4;
    leftInner.position.z = 0.12;
    leftInner.rotation.z = -0.22;
    this.leftEarPivot.add(leftInner);
    const rightInner = new THREE.Mesh(innerEarGeometry, this.materials.porcelain);
    rightInner.scale.z = 0.4;
    rightInner.position.z = 0.12;
    rightInner.rotation.z = 0.22;
    this.rightEarPivot.add(rightInner);

    const maskGeometry = new THREE.SphereGeometry(0.32, 32, 20);
    const leftMask = new THREE.Mesh(maskGeometry, this.materials.mask);
    leftMask.scale.set(1.25, 0.72, 0.18);
    leftMask.position.set(-0.26, 0.05, 0.57);
    leftMask.rotation.z = -0.15;
    this.headPivot.add(leftMask);
    const rightMask = leftMask.clone();
    rightMask.position.x = 0.26;
    rightMask.rotation.z = 0.15;
    this.headPivot.add(rightMask);

    this.leftEyeGroup = this.createEye(-0.24);
    this.rightEyeGroup = this.createEye(0.24);
    this.headPivot.add(this.leftEyeGroup, this.rightEyeGroup);

    const muzzle = markHit(new THREE.Mesh(new THREE.SphereGeometry(0.34, 36, 24), this.materials.porcelain), 'muzzle');
    muzzle.scale.set(1, 0.64, 0.6);
    muzzle.position.set(0, -0.23, 0.57);
    muzzle.castShadow = true;
    this.headPivot.add(muzzle);
    this.hitTargets.push(muzzle);

    const nose = markHit(new THREE.Mesh(new THREE.SphereGeometry(0.12, 28, 20), this.materials.nose), 'muzzle');
    nose.scale.set(1.1, 0.75, 0.72);
    nose.position.set(0, -0.16, 0.82);
    nose.castShadow = true;
    this.headPivot.add(nose);
    this.hitTargets.push(nose);

    this.mouth = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 22, Math.PI), this.materials.nose);
    this.mouth.rotation.z = Math.PI;
    this.mouth.position.set(0, -0.38, 0.79);
    this.headPivot.add(this.mouth);

    const cheekGlowGeometry = new THREE.SphereGeometry(0.07, 16, 12);
    this.leftCheekGlow = new THREE.Mesh(cheekGlowGeometry, this.materials.accent);
    this.leftCheekGlow.scale.set(1.5, 0.45, 0.18);
    this.leftCheekGlow.position.set(-0.36, -0.24, 0.65);
    this.rightCheekGlow = this.leftCheekGlow.clone();
    this.rightCheekGlow.position.x = 0.36;
    this.headPivot.add(this.leftCheekGlow, this.rightCheekGlow);

    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i += 1) {
        const y = -0.24 - i * 0.065;
        const whisker = createWhisker(
          new THREE.Vector3(side * 0.26, y, 0.72),
          new THREE.Vector3(side * (0.56 + i * 0.04), y + 0.02, 0.77),
          new THREE.Vector3(side * (0.83 + i * 0.06), y + (i - 1) * 0.05, 0.68),
          this.materials.whisker
        );
        this.headPivot.add(whisker);
      }
    }
  }

  createEye(x) {
    const group = new THREE.Group();
    group.position.set(x, 0.07, 0.72);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.112, 28, 20), this.materials.glass);
    eye.scale.z = 0.72;
    eye.castShadow = true;
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 14), this.materials.iris);
    iris.position.z = 0.09;
    iris.scale.z = 0.45;
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    catchlight.position.set(-0.016, 0.022, 0.132);
    group.add(eye, iris, catchlight);
    group.userData.eye = eye;
    group.userData.iris = iris;
    return group;
  }

  createLimb({ name, x, y, radius, length, side, leg = false }) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(x, y, leg ? -0.02 : 0.02);
    this.bodyPivot.add(pivot);

    const limb = markHit(makeCapsule(radius, length, this.materials.velvetDark, 20), 'paw');
    limb.position.y = -(length * 0.48 + radius * 0.45);
    limb.scale.z = 0.88;
    pivot.add(limb);
    this.hitTargets.push(limb);

    const paw = markHit(new THREE.Mesh(new THREE.SphereGeometry(radius * 1.2, 24, 18), this.materials.porcelain), 'paw');
    paw.scale.set(1.12, 0.7, 1.18);
    paw.position.y = -(length + radius * 0.55);
    paw.castShadow = true;
    pivot.add(paw);
    this.hitTargets.push(paw);

    if (!leg) pivot.rotation.z = side * 0.08;
    return pivot;
  }

  createLimbs() {
    this.leftArmPivot = this.createLimb({ name: 'LeftArm', x: -0.58, y: 0.43, radius: 0.18, length: 0.5, side: -1 });
    this.rightArmPivot = this.createLimb({ name: 'RightArm', x: 0.58, y: 0.43, radius: 0.18, length: 0.5, side: 1 });
    this.leftLegPivot = this.createLimb({ name: 'LeftLeg', x: -0.34, y: -0.66, radius: 0.21, length: 0.42, side: -1, leg: true });
    this.rightLegPivot = this.createLimb({ name: 'RightLeg', x: 0.34, y: -0.66, radius: 0.21, length: 0.42, side: 1, leg: true });
  }

  createTail() {
    this.tailRoot = new THREE.Group();
    this.tailRoot.position.set(0.52, -0.38, -0.28);
    this.bodyPivot.add(this.tailRoot);
    this.tailSegments = [];
    let parent = this.tailRoot;
    const length = 0.33;
    for (let i = 0; i < 9; i += 1) {
      const pivot = new THREE.Group();
      parent.add(pivot);
      const radius = 0.19 * (1 - i * 0.055);
      const material = i % 2 === 0 ? this.materials.velvetDark : this.materials.velvetMid;
      const segment = markHit(makeCapsule(radius, length * 0.62, material, 18), 'tail');
      segment.rotation.z = Math.PI / 2;
      segment.position.x = length * 0.48;
      segment.scale.z = 0.86;
      pivot.add(segment);
      this.hitTargets.push(segment);
      this.tailSegments.push(pivot);
      const next = new THREE.Group();
      next.position.x = length * 0.84;
      pivot.add(next);
      parent = next;
    }
  }

  createShadow() {
    const material = new THREE.SpriteMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      color: 0x11171a
    });
    this.shadow = new THREE.Sprite(material);
    this.shadow.position.set(0, -1.12, -0.18);
    this.shadow.scale.set(2.15, 0.68, 1);
    this.root.add(this.shadow);
  }

}
