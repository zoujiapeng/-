import * as THREE from 'three';
import { SpringBank } from './Spring.js';
import { mulberry32 } from './random.js';
import { DEFAULT_POSE } from './PetCreatureSupport.js';
import { RigMethods } from './PetCreatureRig.js';
import { RuntimeMethods } from './PetCreatureRuntime.js';

export class PetCreature {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'KuroRoot';
    this.root.position.y = -0.18;
    scene.add(this.root);

    this.random = mulberry32(0x4b55524f);
    this.hitTargets = [];
    this.currentAction = null;
    this.actionElapsed = 0;
    this.actionContext = { side: 1, motion: 1, dragX: 0, dragY: 0 };
    this.settings = { scale: 1, motion: 1, reducedMotion: false };
    this.pointer = { x: 0, y: 0, active: false };
    this.drag = { active: false, velocityX: 0, velocityY: 0 };
    this.sleeping = false;
    this.elapsed = 0;
    this.nextBlinkAt = 2.2;
    this.blinkStartedAt = -1;
    this.lastActionId = null;

    this.springs = new SpringBank(DEFAULT_POSE, 6.2, 0.88);
    this.fastSprings = new SpringBank({ gazeX: 0, gazeY: 0, dragX: 0, dragY: 0 }, 10, 0.82);

    this.createMaterials();
    this.createRig();
    this.createShadow();
  }
}

for (const Source of [RigMethods, RuntimeMethods]) {
  for (const key of Object.getOwnPropertyNames(Source.prototype)) {
    if (key === 'constructor') continue;
    Object.defineProperty(
      PetCreature.prototype,
      key,
      Object.getOwnPropertyDescriptor(Source.prototype, key)
    );
  }
}
