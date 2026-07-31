import * as THREE from 'three';
import { mulberry32, range } from './random.js';

export const DEFAULT_POSE = Object.freeze({
  bodyY: 0,
  bodyPitch: 0,
  bodyRoll: 0,
  bodyYaw: 0,
  headPitch: 0,
  headRoll: 0,
  headYaw: 0,
  headY: 0,
  leftArmX: 0,
  leftArmZ: 0,
  rightArmX: 0,
  rightArmZ: 0,
  leftLegX: 0,
  leftLegZ: 0,
  rightLegX: 0,
  rightLegZ: 0,
  tailCurl: 0,
  tailSwing: 0,
  tailLift: 0,
  earLeft: 0,
  earRight: 0,
  eyeSquint: 0,
  eyeWide: 0,
  glow: 0,
  shadowScale: 0,
  walk: 0,
  sleeping: 0
});

export function markHit(mesh, zone) {
  mesh.userData.hitZone = zone;
  return mesh;
}

export function makeCapsule(radius, length, material, radialSegments = 18) {
  const geometry = new THREE.CapsuleGeometry(radius, length, 8, radialSegments);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createSoftShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 64, 4, 128, 64, 112);
  gradient.addColorStop(0, 'rgba(4, 7, 9, 0.52)');
  gradient.addColorStop(0.44, 'rgba(4, 7, 9, 0.28)');
  gradient.addColorStop(1, 'rgba(4, 7, 9, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createFurLines(rx, ry, rz, count, seed, color, lengthRange = [0.025, 0.075]) {
  const random = mulberry32(seed);
  const positions = new Float32Array(count * 2 * 3);
  for (let i = 0; i < count; i += 1) {
    const u = random() * 2 - 1;
    const theta = random() * Math.PI * 2;
    const ring = Math.sqrt(Math.max(0, 1 - u * u));
    const x = rx * ring * Math.cos(theta);
    const y = ry * u;
    const z = rz * ring * Math.sin(theta);
    const normal = new THREE.Vector3(x / (rx * rx), y / (ry * ry), z / (rz * rz)).normalize();
    const length = range(random, lengthRange[0], lengthRange[1]);
    const jitter = range(random, -0.01, 0.01);
    const index = i * 6;
    positions[index] = x;
    positions[index + 1] = y;
    positions[index + 2] = z;
    positions[index + 3] = x + normal.x * length + jitter;
    positions[index + 4] = y + normal.y * length + Math.abs(jitter) * 0.6;
    positions[index + 5] = z + normal.z * length + jitter;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.renderOrder = 2;
  return lines;
}

export function createWhisker(start, control, end, material) {
  const curve = new THREE.QuadraticBezierCurve3(start, control, end);
  const geometry = new THREE.TubeGeometry(curve, 8, 0.006, 4, false);
  return new THREE.Mesh(geometry, material);
}

export function mergePose(base, overlay) {
  const result = { ...base };
  for (const [key, value] of Object.entries(overlay || {})) {
    if (Number.isFinite(value)) result[key] = (result[key] ?? 0) + value;
  }
  return result;
}
