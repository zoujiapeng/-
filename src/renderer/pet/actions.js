const PI = Math.PI;
const TAU = PI * 2;

const ease = (t) => t * t * (3 - 2 * t);
const pulse = (t) => Math.sin(PI * Math.min(1, Math.max(0, t)));
const wave = (t, cycles = 1, phase = 0) => Math.sin(t * TAU * cycles + phase);
const inOut = (t, a = 0.18, b = 0.82) => {
  if (t <= a) return ease(t / a);
  if (t >= b) return ease((1 - t) / (1 - b));
  return 1;
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const segment = (t, start, end) => ease(clamp((t - start) / (end - start)));

function action(id, events, duration, pose, options = {}) {
  return {
    id,
    events: Array.isArray(events) ? events : [events],
    duration,
    pose,
    zones: options.zones ?? ['any'],
    weight: options.weight ?? 1,
    cooldown: options.cooldown ?? 7,
    energy: options.energy ?? 0,
    affection: options.affection ?? 0,
    annoyance: options.annoyance ?? 0,
    windowMotion: options.windowMotion ?? null,
    tags: options.tags ?? []
  };
}

export const ACTIONS = [
  action('head_nuzzle', 'single', 1.55, (t, c) => {
    const p = inOut(t);
    return {
      headYaw: c.side * -0.28 * p,
      headRoll: c.side * 0.18 * p,
      headPitch: -0.2 * p,
      bodyYaw: c.side * -0.1 * p,
      bodyY: 0.05 * p,
      eyeSquint: 0.52 * p,
      tailSwing: c.side * 0.24 * p,
      glow: 0.18 * p
    };
  }, { zones: ['head', 'ear', 'muzzle'], weight: 1.45, affection: 0.04, cooldown: 8 }),

  action('soft_dodge', 'single', 1.2, (t, c) => {
    const p = pulse(t);
    return {
      headYaw: c.side * 0.52 * p,
      headRoll: c.side * 0.22 * p,
      bodyRoll: c.side * 0.13 * p,
      leftArmZ: c.side > 0 ? -0.6 * p : 0,
      rightArmZ: c.side < 0 ? 0.6 * p : 0,
      eyeWide: 0.42 * p,
      earLeft: -0.18 * p,
      earRight: -0.18 * p
    };
  }, { zones: ['head', 'ear', 'muzzle'], annoyance: 0.018, cooldown: 5 }),

  action('paw_boop', 'single', 1.45, (t, c) => {
    const reach = segment(t, 0.12, 0.42) * (1 - segment(t, 0.68, 0.98));
    const side = c.side || 1;
    return {
      bodyYaw: side * 0.16 * reach,
      headYaw: side * -0.22 * reach,
      headPitch: -0.12 * reach,
      leftArmX: side < 0 ? -1.25 * reach : -0.12 * reach,
      rightArmX: side > 0 ? -1.25 * reach : -0.12 * reach,
      leftArmZ: side < 0 ? 0.32 * reach : 0,
      rightArmZ: side > 0 ? -0.32 * reach : 0,
      eyeSquint: 0.18 * reach,
      glow: 0.28 * reach
    };
  }, { zones: ['head', 'muzzle', 'body', 'paw'], weight: 1.2, cooldown: 9 }),

  action('ear_flick', 'single', 0.95, (t, c) => {
    const flick = wave(t, 2.4) * pulse(t);
    return {
      earLeft: c.side < 0 ? flick * 0.58 : flick * 0.12,
      earRight: c.side > 0 ? -flick * 0.58 : -flick * 0.12,
      headRoll: c.side * 0.12 * pulse(t),
      eyeSquint: 0.22 * pulse(t)
    };
  }, { zones: ['ear'], weight: 1.75, cooldown: 4 }),

  action('tail_recoil', 'single', 1.25, (t, c) => {
    const p = pulse(t);
    return {
      bodyYaw: -c.side * 0.34 * p,
      headYaw: c.side * 0.62 * p,
      tailCurl: 0.9 * p,
      tailLift: 0.46 * p,
      eyeWide: 0.3 * p,
      earLeft: -0.2 * p,
      earRight: -0.2 * p
    };
  }, { zones: ['tail'], weight: 2.3, annoyance: 0.035, cooldown: 4 }),

  action('belly_guard', 'single', 1.5, (t, c) => {
    const p = inOut(t, 0.15, 0.75);
    return {
      bodyPitch: -0.18 * p,
      bodyY: -0.05 * p,
      leftArmX: -1.15 * p,
      rightArmX: -1.15 * p,
      leftArmZ: 0.35 * p,
      rightArmZ: -0.35 * p,
      headPitch: -0.15 * p,
      eyeSquint: 0.42 * p,
      tailCurl: 0.5 * p
    };
  }, { zones: ['body'], weight: 0.9, annoyance: 0.02, cooldown: 7 }),

  action('curious_tilt', 'single', 1.65, (t, c) => {
    const p = inOut(t);
    return {
      headRoll: c.side * 0.38 * p,
      headYaw: c.side * -0.18 * p,
      headPitch: 0.08 * p,
      earLeft: c.side > 0 ? 0.25 * p : -0.04 * p,
      earRight: c.side < 0 ? -0.25 * p : 0.04 * p,
      eyeWide: 0.25 * p,
      tailSwing: -c.side * 0.18 * p
    };
  }, { zones: ['any'], weight: 0.95, cooldown: 6 }),

  action('happy_shiver', 'single', 1.15, (t) => {
    const p = pulse(t);
    return {
      bodyY: 0.04 * p,
      bodyRoll: wave(t, 4) * 0.035 * p,
      headRoll: wave(t, 4, 0.5) * 0.045 * p,
      earLeft: wave(t, 5) * 0.12 * p,
      earRight: -wave(t, 5) * 0.12 * p,
      tailSwing: wave(t, 3) * 0.55 * p,
      eyeSquint: 0.38 * p,
      glow: 0.32 * p
    };
  }, { zones: ['head', 'body'], affection: 0.025, cooldown: 10 }),

  action('leap_twirl', 'double', 1.65, (t, c) => {
    const jump = Math.sin(PI * t);
    const spin = ease(t) * TAU * c.side;
    return {
      bodyY: 0.72 * jump,
      bodyYaw: spin,
      bodyPitch: -0.16 * jump,
      leftArmZ: -0.75 * jump,
      rightArmZ: 0.75 * jump,
      leftLegX: 0.5 * jump,
      rightLegX: -0.45 * jump,
      tailCurl: 0.6 * jump,
      tailLift: 0.5 * jump,
      eyeWide: 0.25 * jump,
      glow: 0.55 * jump,
      shadowScale: -0.38 * jump
    };
  }, { zones: ['any'], weight: 1.25, energy: -0.06, cooldown: 14 }),

  action('play_dead', 'double', 2.65, (t, c) => {
    const fall = segment(t, 0.04, 0.28);
    const recover = segment(t, 0.78, 1);
    const hold = fall * (1 - recover);
    return {
      bodyRoll: c.side * 1.35 * hold,
      bodyY: -0.28 * hold,
      headRoll: c.side * 0.45 * hold,
      leftArmZ: -0.7 * hold,
      rightArmZ: 0.7 * hold,
      leftLegZ: -0.35 * hold,
      rightLegZ: 0.35 * hold,
      eyeSquint: 0.94 * hold,
      tailCurl: 0.75 * hold,
      shadowScale: 0.2 * hold
    };
  }, { zones: ['body', 'head', 'any'], weight: 0.8, cooldown: 28 }),

  action('cursor_hunt', 'double', 2.0, (t, c) => {
    const crouch = inOut(t, 0.15, 0.76);
    const pounce = segment(t, 0.52, 0.76) * (1 - segment(t, 0.8, 1));
    return {
      bodyY: -0.18 * crouch + 0.38 * pounce,
      bodyPitch: 0.23 * crouch - 0.4 * pounce,
      headPitch: -0.18 * crouch,
      headYaw: c.side * -0.22 * crouch,
      leftArmX: -0.9 * pounce,
      rightArmX: -0.9 * pounce,
      tailLift: 0.62 * crouch,
      tailSwing: wave(t, 3) * 0.25 * crouch,
      eyeWide: 0.42 * crouch,
      shadowScale: -0.22 * pounce
    };
  }, { zones: ['any'], weight: 1.1, energy: -0.045, cooldown: 16 }),

  action('celebrate', 'double', 1.75, (t) => {
    const p = pulse(t);
    return {
      bodyY: 0.2 * Math.abs(wave(t, 2)) * p,
      bodyRoll: wave(t, 2) * 0.12 * p,
      headRoll: -wave(t, 2) * 0.14 * p,
      leftArmZ: -1.25 * p,
      rightArmZ: 1.25 * p,
      tailSwing: wave(t, 2.5) * 0.72 * p,
      eyeSquint: 0.48 * p,
      glow: 0.65 * p
    };
  }, { zones: ['any'], affection: 0.035, cooldown: 18 }),

  action('menu_bow', 'right', 1.1, (t, c) => {
    const p = pulse(t);
    return {
      bodyPitch: 0.32 * p,
      headPitch: 0.28 * p,
      headYaw: c.side * -0.12 * p,
      leftArmX: -0.35 * p,
      rightArmX: -0.35 * p,
      tailLift: 0.18 * p,
      eyeSquint: 0.18 * p
    };
  }, { zones: ['any'], weight: 1.2, cooldown: 5 }),

  action('menu_inspect', 'right', 1.25, (t, c) => {
    const p = inOut(t);
    return {
      headRoll: c.side * 0.28 * p,
      headYaw: c.side * -0.32 * p,
      bodyYaw: c.side * -0.1 * p,
      eyeWide: 0.3 * p,
      earLeft: 0.12 * p,
      earRight: -0.12 * p,
      tailSwing: -c.side * 0.16 * p
    };
  }, { zones: ['any'], cooldown: 4 }),

  action('menu_push', 'right', 1.3, (t, c) => {
    const reach = inOut(t, 0.18, 0.7);
    return {
      bodyYaw: c.side * 0.14 * reach,
      headYaw: c.side * -0.18 * reach,
      leftArmX: c.side < 0 ? -1.05 * reach : -0.2 * reach,
      rightArmX: c.side > 0 ? -1.05 * reach : -0.2 * reach,
      eyeSquint: 0.22 * reach
    };
  }, { zones: ['any'], weight: 0.75, cooldown: 8 }),

  action('drag_cling', 'drag_start', 1000, (t, c) => ({
    bodyPitch: -0.1,
    bodyRoll: c.dragX * -0.12,
    headRoll: c.dragX * 0.08,
    leftArmX: -1.05,
    rightArmX: -1.05,
    leftArmZ: 0.42,
    rightArmZ: -0.42,
    leftLegX: 0.42,
    rightLegX: 0.42,
    tailCurl: 0.48,
    tailSwing: c.dragX * -0.35,
    eyeWide: 0.34
  }), { zones: ['head', 'muzzle', 'body', 'paw'], cooldown: 0 }),

  action('drag_dangle', 'drag_start', 1000, (t, c) => ({
    bodyPitch: 0.08,
    bodyRoll: c.dragX * -0.16,
    headPitch: 0.12,
    leftArmX: -0.35,
    rightArmX: -0.35,
    leftLegX: 0.72,
    rightLegX: 0.68,
    tailLift: -0.32,
    tailSwing: c.dragX * -0.52,
    eyeWide: 0.26
  }), { zones: ['tail', 'ear'], cooldown: 0 }),

  action('land_soft', 'release_soft', 1.1, (t) => {
    const impact = Math.exp(-t * 9) * Math.sin(t * 26);
    return {
      bodyY: -0.12 * Math.abs(impact),
      bodyPitch: 0.12 * impact,
      leftLegX: -0.2 * impact,
      rightLegX: -0.2 * impact,
      tailLift: 0.22 * impact,
      eyeSquint: 0.18 * Math.max(0, impact)
    };
  }, { zones: ['any'], cooldown: 0 }),

  action('release_tumble', 'release_fast', 1.85, (t, c) => {
    const p = pulse(t);
    return {
      bodyRoll: c.side * TAU * ease(t),
      bodyY: 0.28 * p,
      headRoll: c.side * 0.42 * p,
      leftArmZ: -0.65 * p,
      rightArmZ: 0.65 * p,
      tailCurl: 0.72 * p,
      eyeWide: 0.38 * p,
      shadowScale: -0.2 * p
    };
  }, { zones: ['any'], cooldown: 0 }),

  action('release_offended', 'release_fast', 2.1, (t, c) => {
    const recover = inOut(t, 0.12, 0.86);
    return {
      bodyYaw: c.side * 0.48 * recover,
      headYaw: c.side * -0.76 * recover,
      headRoll: c.side * 0.12 * recover,
      leftArmX: -0.45 * recover,
      rightArmX: -0.45 * recover,
      tailLift: 0.42 * recover,
      tailSwing: wave(t, 3) * 0.22 * recover,
      eyeSquint: 0.52 * recover,
      earLeft: -0.28 * recover,
      earRight: -0.28 * recover
    };
  }, { zones: ['any'], annoyance: 0.06, cooldown: 0 }),

  action('idle_groom', 'idle', 3.4, (t, c) => {
    const p = inOut(t, 0.12, 0.9);
    const scrub = wave(t, 4) * p;
    return {
      bodyPitch: 0.16 * p,
      headPitch: 0.24 * p,
      headYaw: c.side * 0.18 * p,
      leftArmX: c.side < 0 ? -1.05 * p + scrub * 0.12 : -0.12,
      rightArmX: c.side > 0 ? -1.05 * p + scrub * 0.12 : -0.12,
      leftArmZ: c.side < 0 ? 0.28 * p : 0,
      rightArmZ: c.side > 0 ? -0.28 * p : 0,
      eyeSquint: 0.22 * p,
      tailCurl: 0.25 * p
    };
  }, { zones: ['any'], weight: 1.25, cooldown: 24, energy: 0.015 }),

  action('idle_stretch', 'idle', 2.65, (t) => {
    const p = inOut(t, 0.16, 0.82);
    return {
      bodyY: -0.11 * p,
      bodyPitch: 0.28 * p,
      headPitch: -0.22 * p,
      leftArmX: -1.05 * p,
      rightArmX: -1.05 * p,
      leftArmZ: -0.24 * p,
      rightArmZ: 0.24 * p,
      tailLift: 0.38 * p,
      eyeSquint: 0.42 * p
    };
  }, { zones: ['any'], weight: 1.15, cooldown: 28, energy: 0.025 }),

  action('idle_peek', 'idle', 2.25, (t, c) => {
    const p = inOut(t);
    return {
      bodyYaw: c.side * 0.26 * p,
      bodyRoll: c.side * -0.08 * p,
      headYaw: c.side * -0.72 * p,
      headRoll: c.side * 0.18 * p,
      eyeWide: 0.32 * p,
      earLeft: c.side > 0 ? 0.22 * p : -0.04,
      earRight: c.side < 0 ? -0.22 * p : 0.04,
      tailSwing: c.side * 0.16 * p
    };
  }, { zones: ['any'], weight: 1.35, cooldown: 16 }),

  action('idle_tail_chase', 'idle', 3.1, (t, c) => {
    const p = inOut(t, 0.1, 0.92);
    return {
      bodyYaw: wave(t, 1.5) * 0.5 * p,
      headYaw: c.side * 0.75 * p + wave(t, 1.5) * -0.4 * p,
      bodyRoll: wave(t, 1.5) * 0.08 * p,
      tailCurl: 0.78 * p,
      tailSwing: wave(t, 1.5) * 0.45 * p,
      eyeWide: 0.24 * p
    };
  }, { zones: ['any'], weight: 0.68, cooldown: 45, energy: -0.03 }),

  action('idle_listen', 'idle', 2.4, (t, c) => {
    const p = inOut(t);
    return {
      headYaw: c.side * 0.42 * p,
      headRoll: c.side * -0.12 * p,
      earLeft: c.side < 0 ? 0.42 * p : -0.08 * p,
      earRight: c.side > 0 ? -0.42 * p : 0.08 * p,
      eyeWide: 0.18 * p,
      tailLift: 0.12 * p
    };
  }, { zones: ['any'], weight: 1.45, cooldown: 13 }),

  action('idle_sneeze', 'idle', 1.15, (t) => {
    const prep = segment(t, 0, 0.45);
    const snap = Math.exp(-Math.max(0, t - 0.46) * 11) * Math.sin(Math.max(0, t - 0.46) * 32);
    return {
      headPitch: -0.2 * prep + 0.48 * snap,
      bodyPitch: -0.08 * prep + 0.18 * snap,
      earLeft: -0.26 * Math.abs(snap),
      earRight: -0.26 * Math.abs(snap),
      eyeSquint: 0.9 * Math.max(prep * 0.4, Math.abs(snap)),
      tailSwing: 0.2 * snap
    };
  }, { zones: ['any'], weight: 0.45, cooldown: 58 }),

  action('walk_left', 'wander', 4.2, (t) => {
    const p = inOut(t, 0.1, 0.9);
    return {
      bodyY: Math.abs(wave(t, 4)) * 0.035 * p,
      bodyYaw: -0.18 * p,
      headYaw: -0.12 * p,
      leftArmX: wave(t, 4) * 0.58 * p,
      rightArmX: -wave(t, 4) * 0.58 * p,
      leftLegX: -wave(t, 4) * 0.52 * p,
      rightLegX: wave(t, 4) * 0.52 * p,
      tailSwing: wave(t, 2) * 0.36 * p,
      tailLift: 0.16 * p,
      walk: -1 * p
    };
  }, { zones: ['any'], cooldown: 22, windowMotion: -1, energy: -0.025 }),

  action('walk_right', 'wander', 4.2, (t) => {
    const p = inOut(t, 0.1, 0.9);
    return {
      bodyY: Math.abs(wave(t, 4)) * 0.035 * p,
      bodyYaw: 0.18 * p,
      headYaw: 0.12 * p,
      leftArmX: wave(t, 4) * 0.58 * p,
      rightArmX: -wave(t, 4) * 0.58 * p,
      leftLegX: -wave(t, 4) * 0.52 * p,
      rightLegX: wave(t, 4) * 0.52 * p,
      tailSwing: wave(t, 2) * 0.36 * p,
      tailLift: 0.16 * p,
      walk: 1 * p
    };
  }, { zones: ['any'], cooldown: 22, windowMotion: 1, energy: -0.025 }),

  action('fall_asleep', 'sleep', 2.8, (t) => {
    const p = ease(t);
    return {
      bodyY: -0.24 * p,
      bodyPitch: 0.22 * p,
      headPitch: 0.34 * p,
      headRoll: 0.12 * p,
      leftArmX: -0.48 * p,
      rightArmX: -0.42 * p,
      leftLegX: 0.28 * p,
      rightLegX: 0.24 * p,
      tailCurl: 0.72 * p,
      tailLift: -0.16 * p,
      eyeSquint: 1 * p,
      sleeping: p
    };
  }, { zones: ['any'], cooldown: 0 }),

  action('wake_up', 'wake', 2.0, (t) => {
    const p = pulse(t);
    return {
      bodyY: 0.12 * p,
      bodyPitch: -0.16 * p,
      headPitch: -0.26 * p,
      leftArmZ: -0.75 * p,
      rightArmZ: 0.75 * p,
      eyeWide: 0.38 * p,
      tailLift: 0.26 * p,
      glow: 0.42 * p
    };
  }, { zones: ['any'], cooldown: 0 }),

  action('manual_play', 'manual_play', 2.2, (t) => {
    const p = pulse(t);
    return {
      bodyY: Math.abs(wave(t, 2.5)) * 0.15 * p,
      bodyRoll: wave(t, 2.5) * 0.14 * p,
      headRoll: -wave(t, 2.5) * 0.18 * p,
      leftArmZ: -0.85 * p,
      rightArmZ: 0.85 * p,
      tailSwing: wave(t, 3.5) * 0.7 * p,
      eyeSquint: 0.36 * p,
      glow: 0.54 * p
    };
  }, { zones: ['any'], cooldown: 0 })
];

export const ACTION_BY_ID = new Map(ACTIONS.map((item) => [item.id, item]));

export function sampleAction(actionDef, elapsed, context) {
  const duration = Math.max(0.001, actionDef.duration / Math.max(0.4, context.motion || 1));
  const t = actionDef.duration > 100 ? 0.5 : clamp(elapsed / duration);
  return {
    pose: actionDef.pose(t, context),
    progress: t,
    done: actionDef.duration <= 100 ? elapsed >= duration : false
  };
}
