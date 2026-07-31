import test from 'node:test';
import assert from 'node:assert/strict';
import { BehaviorBrain } from '../src/renderer/pet/BehaviorBrain.js';

function clock() {
  let time = 0;
  return {
    now: () => time,
    advance: (seconds) => { time += seconds; }
  };
}

test('repeated head clicks produce varied actions', () => {
  const c = clock();
  const brain = new BehaviorBrain({ seed: 42, now: c.now });
  const actions = [];
  for (let i = 0; i < 12; i += 1) {
    const selected = brain.choose('single', 'head');
    assert.ok(selected);
    actions.push(selected.id);
    c.advance(12);
  }
  assert.ok(new Set(actions).size >= 4, `expected variety, got ${actions.join(', ')}`);
  for (let i = 5; i < actions.length; i += 1) {
    assert.notEqual(actions[i], actions[i - 1], 'action should not immediately repeat');
  }
});

test('zone-specific tail reaction is selectable', () => {
  const c = clock();
  const brain = new BehaviorBrain({ seed: 11, now: c.now });
  const selected = brain.choose('single', 'tail');
  assert.equal(selected?.id, 'tail_recoil');
});

test('sleeping blocks autonomous actions', () => {
  const c = clock();
  const brain = new BehaviorBrain({ seed: 9, now: c.now });
  brain.setSleeping(true);
  c.advance(100);
  const result = brain.tick({ dt: 1, canAct: true, wanderEnabled: true, reducedMotion: false });
  assert.equal(result, null);
});
