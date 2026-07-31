import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PetCreature } from './pet/PetCreature.js';
import { BehaviorBrain } from './pet/BehaviorBrain.js';
import { RadialMenu } from './ui/RadialMenu.js';
import { SoundEngine } from './ui/SoundEngine.js';

const api = window.petAPI ?? {
  setIgnoreMouse: () => {},
  beginDrag: () => {},
  drag: () => {},
  endDrag: () => {},
  nudgeWindow: () => {},
  getEnvironment: async () => null,
  getSettings: async () => ({ scale: 1, motion: 1, wander: true, alwaysOnTop: true, startWithWindows: false, sound: false, reducedMotion: false, sleeping: false }),
  updateSettings: async (patch) => patch,
  command: () => {},
  onSettingsChanged: () => () => {}
};

const canvas = document.querySelector('#pet-canvas');
const stage = document.querySelector('#stage');
const settingsPanel = document.querySelector('#settings-panel');
const radialElement = document.querySelector('#radial-menu');
const raycaster = new THREE.Raycaster();
const mouseNdc = new THREE.Vector2();
const sound = new SoundEngine();

const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  premultipliedAlpha: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false
});
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
camera.position.set(0, 0.15, 7.35);
camera.lookAt(0, 0.12, 0);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.045).texture;
pmrem.dispose();

const key = new THREE.DirectionalLight(0xfff6e8, 3.15);
key.position.set(-3.2, 5.4, 5.6);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -3;
key.shadow.camera.right = 3;
key.shadow.camera.top = 3;
key.shadow.camera.bottom = -3;
key.shadow.bias = -0.0008;
scene.add(key);

const fill = new THREE.DirectionalLight(0xc7e8ee, 0.72);
fill.position.set(3.6, 1.5, 4.5);
scene.add(fill);

const rim = new THREE.DirectionalLight(0x75dbe3, 1.25);
rim.position.set(2.7, 2.8, -4.2);
scene.add(rim);
scene.add(new THREE.HemisphereLight(0xe9eeee, 0x111519, 0.52));

const pet = new PetCreature(scene);
const brain = new BehaviorBrain();
let settings = await api.getSettings();
pet.setSettings(settings);
pet.setSleeping(settings.sleeping);
brain.setSleeping(settings.sleeping);
sound.setEnabled(settings.sound);

const pointerState = {
  down: false,
  pointerId: null,
  zone: 'any',
  side: 1,
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  lastTime: 0,
  velocityX: 0,
  velocityY: 0,
  dragging: false,
  overPet: false
};

let pendingClick = null;
let ignoreMouse = true;
let lastFrame = performance.now();
let lastRendered = 0;
let lastWindowNudge = 0;
let settingsSaveTimer = null;

function setIgnoreMouse(value) {
  const next = Boolean(value);
  if (next === ignoreMouse) return;
  ignoreMouse = next;
  api.setIgnoreMouse(next);
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(1, height);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function raycastAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouseNdc, camera);
  const intersections = raycaster.intersectObjects(pet.getHitTargets(), false);
  const hit = intersections[0];
  if (!hit) return null;
  const worldCenter = new THREE.Vector3();
  pet.root.getWorldPosition(worldCenter);
  return {
    zone: hit.object.userData.hitZone || 'body',
    side: hit.point.x >= worldCenter.x ? 1 : -1,
    point: hit.point,
    object: hit.object
  };
}

function uiLocksInput() {
  return radialMenu.isOpen() || settingsPanel.classList.contains('is-open');
}

function updatePointerLook(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  pet.setPointer(x, y, true);
}

function wakeIfNeeded() {
  if (!settings.sleeping) return false;
  applySettingsPatch({ sleeping: false });
  brain.setSleeping(false);
  pet.setSleeping(false);
  pet.startAction(brain.chooseById('wake_up', 'wake'), { side: pointerState.side });
  sound.chirp('bright');
  return true;
}

function playInteraction(eventType, zone, side, metadata = {}) {
  if (wakeIfNeeded()) return;
  const action = brain.choose(eventType, zone, metadata);
  if (!action) return;
  pet.startAction(action, { side, zone, ...metadata });
  if (eventType === 'double') sound.chirp('bright');
  else if (action.id.includes('nuzzle') || action.id.includes('happy')) sound.purr();
  else sound.chirp('soft');
}

function scheduleClick(zone, side) {
  const now = performance.now();
  if (pendingClick && now - pendingClick.time < 285) {
    clearTimeout(pendingClick.timer);
    pendingClick = null;
    playInteraction('double', zone, side);
    return;
  }
  const timer = setTimeout(() => {
    playInteraction('single', zone, side);
    pendingClick = null;
  }, 245);
  pendingClick = { time: now, timer, zone, side };
}

const radialMenu = new RadialMenu(radialElement, async (action) => {
  radialMenu.hide();
  switch (action) {
    case 'play':
      if (settings.sleeping) wakeIfNeeded();
      else {
        pet.startAction(brain.chooseById('manual_play', 'manual_play'), { side: pointerState.side });
        sound.chirp('bright');
      }
      break;
    case 'sleep': {
      const sleeping = !settings.sleeping;
      applySettingsPatch({ sleeping });
      brain.setSleeping(sleeping);
      pet.setSleeping(sleeping);
      if (sleeping) pet.stopAction();
      else pet.startAction(brain.chooseById('wake_up', 'wake'), { side: pointerState.side });
      break;
    }
    case 'wander': {
      const nextWander = !settings.wander;
      applySettingsPatch({ wander: nextWander });
      if (nextWander) {
        const actionId = pointerState.side > 0 ? 'walk_right' : 'walk_left';
        pet.startAction(brain.chooseById(actionId, 'wander'), { side: pointerState.side });
      }
      break;
    }
    case 'settings':
      openSettings();
      break;
    case 'hide': api.command('hide'); break;
    case 'quit': api.command('quit'); break;
    default: break;
  }
  if (!uiLocksInput() && !pointerState.overPet) setIgnoreMouse(true);
});

function openSettings() {
  radialMenu.hide();
  settingsPanel.classList.add('is-open');
  settingsPanel.setAttribute('aria-hidden', 'false');
  setIgnoreMouse(false);
  syncSettingsControls();
}

function closeSettings() {
  settingsPanel.classList.remove('is-open');
  settingsPanel.setAttribute('aria-hidden', 'true');
  if (!pointerState.overPet) setIgnoreMouse(true);
}

document.querySelector('#settings-close').addEventListener('click', closeSettings);
document.querySelector('#reset-position').addEventListener('click', () => api.command('reset-position'));

const controls = {
  scale: document.querySelector('#setting-scale'),
  motion: document.querySelector('#setting-motion'),
  wander: document.querySelector('#setting-wander'),
  reducedMotion: document.querySelector('#setting-reduced'),
  sound: document.querySelector('#setting-sound'),
  alwaysOnTop: document.querySelector('#setting-top'),
  startWithWindows: document.querySelector('#setting-startup')
};

function syncSettingsControls() {
  controls.scale.value = settings.scale;
  controls.motion.value = settings.motion;
  controls.wander.checked = settings.wander;
  controls.reducedMotion.checked = settings.reducedMotion;
  controls.sound.checked = settings.sound;
  controls.alwaysOnTop.checked = settings.alwaysOnTop;
  controls.startWithWindows.checked = settings.startWithWindows;
}

async function applySettingsPatch(patch, immediate = true) {
  settings = { ...settings, ...patch };
  pet.setSettings(settings);
  pet.setSleeping(settings.sleeping);
  brain.setSleeping(settings.sleeping);
  sound.setEnabled(settings.sound);
  syncSettingsControls();
  if (!immediate) return;
  settings = { ...settings, ...(await api.updateSettings(patch)) };
  syncSettingsControls();
}

function debouncedSettingsPatch(patch) {
  applySettingsPatch(patch, false);
  clearTimeout(settingsSaveTimer);
  settingsSaveTimer = setTimeout(() => applySettingsPatch(patch, true), 100);
}

controls.scale.addEventListener('input', () => debouncedSettingsPatch({ scale: Number(controls.scale.value) }));
controls.motion.addEventListener('input', () => debouncedSettingsPatch({ motion: Number(controls.motion.value) }));
controls.wander.addEventListener('change', () => applySettingsPatch({ wander: controls.wander.checked }));
controls.reducedMotion.addEventListener('change', () => applySettingsPatch({ reducedMotion: controls.reducedMotion.checked }));
controls.sound.addEventListener('change', () => applySettingsPatch({ sound: controls.sound.checked }));
controls.alwaysOnTop.addEventListener('change', () => applySettingsPatch({ alwaysOnTop: controls.alwaysOnTop.checked }));
controls.startWithWindows.addEventListener('change', () => applySettingsPatch({ startWithWindows: controls.startWithWindows.checked }));
syncSettingsControls();

api.onSettingsChanged((next) => {
  const sleepingChanged = next.sleeping !== settings.sleeping;
  settings = { ...settings, ...next };
  pet.setSettings(settings);
  pet.setSleeping(settings.sleeping);
  brain.setSleeping(settings.sleeping);
  sound.setEnabled(settings.sound);
  syncSettingsControls();
  if (sleepingChanged) {
    if (settings.sleeping) pet.stopAction();
    else pet.startAction(brain.chooseById('wake_up', 'wake'), { side: 1 });
  }
});

stage.addEventListener('mousemove', (event) => {
  updatePointerLook(event);
  const hit = raycastAt(event.clientX, event.clientY);
  pointerState.overPet = Boolean(hit);
  if (!pointerState.down && !uiLocksInput()) setIgnoreMouse(!hit);

  if (!pointerState.down || (event.pointerId != null && event.pointerId !== pointerState.pointerId)) return;
  const now = performance.now();
  const dx = event.screenX - pointerState.lastX;
  const dy = event.screenY - pointerState.lastY;
  const dt = Math.max(1, now - pointerState.lastTime) / 1000;
  const instantVx = dx / dt;
  const instantVy = dy / dt;
  pointerState.velocityX = pointerState.velocityX * 0.72 + instantVx * 0.28;
  pointerState.velocityY = pointerState.velocityY * 0.72 + instantVy * 0.28;
  pointerState.lastX = event.screenX;
  pointerState.lastY = event.screenY;
  pointerState.lastTime = now;

  const travel = Math.hypot(event.screenX - pointerState.startX, event.screenY - pointerState.startY);
  if (!pointerState.dragging && travel > 6) {
    pointerState.dragging = true;
    if (pendingClick) {
      clearTimeout(pendingClick.timer);
      pendingClick = null;
    }
    if (settings.sleeping) wakeIfNeeded();
    const dragAction = brain.choose('drag_start', pointerState.zone, {});
    pet.startAction(dragAction, { side: pointerState.side, zone: pointerState.zone });
    pet.setDragging(true, pointerState.velocityX, pointerState.velocityY);
    api.beginDrag(pointerState.startX, pointerState.startY);
  }

  if (pointerState.dragging) {
    api.drag(event.screenX, event.screenY);
    pet.setDragging(true, pointerState.velocityX, pointerState.velocityY);
  }
});

stage.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  if (event.target.closest('.settings-panel, .radial-menu')) return;
  const hit = raycastAt(event.clientX, event.clientY);
  if (!hit) {
    radialMenu.hide();
    return;
  }
  event.preventDefault();
  pointerState.down = true;
  pointerState.pointerId = event.pointerId;
  pointerState.zone = hit.zone;
  pointerState.side = hit.side;
  pointerState.startX = event.screenX;
  pointerState.startY = event.screenY;
  pointerState.lastX = event.screenX;
  pointerState.lastY = event.screenY;
  pointerState.lastTime = performance.now();
  pointerState.velocityX = 0;
  pointerState.velocityY = 0;
  pointerState.dragging = false;
  canvas.setPointerCapture?.(event.pointerId);
});

function finishPointer(event) {
  if (!pointerState.down || (event.pointerId != null && event.pointerId !== pointerState.pointerId)) return;
  const wasDragging = pointerState.dragging;
  const releaseSpeed = Math.hypot(pointerState.velocityX, pointerState.velocityY);
  pointerState.down = false;
  pointerState.pointerId = null;
  pointerState.dragging = false;
  canvas.releasePointerCapture?.(event.pointerId);

  if (wasDragging) {
    api.endDrag();
    pet.setDragging(false, pointerState.velocityX, pointerState.velocityY);
    const eventType = releaseSpeed > 850 ? 'release_fast' : 'release_soft';
    playInteraction(eventType, pointerState.zone, Math.sign(pointerState.velocityX) || pointerState.side, { releaseSpeed });
  } else {
    scheduleClick(pointerState.zone, pointerState.side);
  }
}
stage.addEventListener('pointerup', finishPointer);
stage.addEventListener('pointercancel', (event) => {
  if (pointerState.dragging) api.endDrag();
  pet.setDragging(false, 0, 0);
  pointerState.down = false;
  pointerState.dragging = false;
  pointerState.pointerId = null;
  canvas.releasePointerCapture?.(event.pointerId);
});

stage.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  if (event.target.closest('.settings-panel')) return;
  const hit = raycastAt(event.clientX, event.clientY);
  if (!hit) {
    radialMenu.hide();
    if (!pointerState.overPet) setIgnoreMouse(true);
    return;
  }
  pointerState.zone = hit.zone;
  pointerState.side = hit.side;
  if (settings.sleeping) wakeIfNeeded();
  else playInteraction('right', hit.zone, hit.side);
  setTimeout(() => radialMenu.show(event.clientX, event.clientY), 140);
  setIgnoreMouse(false);
});

stage.addEventListener('pointerleave', () => {
  pet.setPointer(0, 0, false);
  pointerState.overPet = false;
  if (!pointerState.down && !uiLocksInput()) setIgnoreMouse(true);
});

stage.addEventListener('click', (event) => {
  if (radialMenu.isOpen() && !event.target.closest('.radial-menu')) radialMenu.hide();
});

function animate(now) {
  requestAnimationFrame(animate);
  const sleepingFrameLimit = settings.sleeping ? 1000 / 30 : 0;
  if (sleepingFrameLimit && now - lastRendered < sleepingFrameLimit) return;
  lastRendered = now;

  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;

  const autonomous = brain.tick({
    dt,
    canAct: !pet.isBusy() && !pointerState.dragging && !uiLocksInput(),
    wanderEnabled: settings.wander,
    reducedMotion: settings.reducedMotion
  });
  if (autonomous) pet.startAction(autonomous, { side: autonomous.id.endsWith('right') ? 1 : -1 });

  const result = pet.update(dt);
  if (Math.abs(result.windowMotion) > 0.02 && now - lastWindowNudge > 24) {
    lastWindowNudge = now;
    api.nudgeWindow(result.windowMotion * 2.1, 0);
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

window.addEventListener('beforeunload', () => {
  renderer.dispose();
  scene.environment?.dispose?.();
});
