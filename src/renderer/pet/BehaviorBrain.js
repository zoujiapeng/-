import { ACTIONS, ACTION_BY_ID } from './actions.js';
import { choose, mulberry32, range } from './random.js';

const NOW = () => performance.now() / 1000;

export class BehaviorBrain {
  constructor({ seed = Math.floor(Math.random() * 0xffffffff), now = NOW } = {}) {
    this.random = mulberry32(seed);
    this.now = now;
    this.recent = [];
    this.cooldowns = new Map();
    this.state = {
      energy: 0.78,
      affection: 0.45,
      curiosity: 0.68,
      annoyance: 0.04,
      sleeping: false
    };
    this.nextIdleAt = this.now() + range(this.random, 7, 12);
    this.nextWanderAt = this.now() + range(this.random, 22, 38);
    this.lastInteractionAt = this.now();
  }

  setSleeping(value) {
    this.state.sleeping = Boolean(value);
  }

  updateMood(dt) {
    this.state.energy = Math.min(1, this.state.energy + dt * (this.state.sleeping ? 0.028 : 0.0012));
    this.state.annoyance = Math.max(0, this.state.annoyance - dt * 0.008);
    this.state.curiosity = Math.min(1, this.state.curiosity + dt * 0.002);
  }

  score(action, event, zone, now) {
    const lastUsed = this.cooldowns.get(action.id) ?? -Infinity;
    const cooldownRemaining = action.cooldown - (now - lastUsed);
    if (cooldownRemaining > 0 && action.cooldown > 0) return -Infinity;
    if (!action.events.includes(event)) return -Infinity;
    if (!action.zones.includes('any') && !action.zones.includes(zone)) return -Infinity;

    let score = action.weight;
    const recentIndex = this.recent.lastIndexOf(action.id);
    if (recentIndex >= 0) score *= Math.max(0.04, 0.22 + (this.recent.length - recentIndex) * 0.08);
    if (this.recent.slice(-5).includes(action.id)) score *= 0.04;

    if (action.tags.includes('gentle')) score *= 0.75 + this.state.affection;
    if (event === 'single') {
      score *= 0.82 + this.state.curiosity * 0.5;
      if (this.state.annoyance > 0.45 && ['head_nuzzle', 'happy_shiver'].includes(action.id)) score *= 0.18;
      if (this.state.annoyance > 0.3 && ['soft_dodge', 'tail_recoil', 'belly_guard'].includes(action.id)) score *= 1.6;
    }
    if (event === 'idle') score *= 0.75 + this.state.energy * 0.55;
    if (event === 'double') score *= 0.72 + this.state.energy * 0.7;

    return score * range(this.random, 0.78, 1.22);
  }

  choose(event, zone = 'any', metadata = {}) {
    const now = this.now();
    const scored = ACTIONS
      .map((candidate) => ({ candidate, score: this.score(candidate, event, zone, now) }))
      .filter((entry) => Number.isFinite(entry.score) && entry.score > 0)
      .sort((a, b) => b.score - a.score);

    if (!scored.length) return null;
    const explicitZoneMatches = zone === 'any'
      ? []
      : scored.filter(({ candidate }) => !candidate.zones.includes('any') && candidate.zones.includes(zone));
    const ranked = explicitZoneMatches.length ? explicitZoneMatches : scored;
    const lastAction = this.recent.at(-1);
    const withoutImmediateRepeat = ranked.filter(({ candidate }) => candidate.id !== lastAction);
    const selectable = withoutImmediateRepeat.length ? withoutImmediateRepeat : ranked;
    const pool = selectable.slice(0, Math.min(4, selectable.length));
    const total = pool.reduce((sum, entry) => sum + entry.score, 0);
    let cursor = this.random() * total;
    let selected = pool[0].candidate;
    for (const entry of pool) {
      cursor -= entry.score;
      if (cursor <= 0) {
        selected = entry.candidate;
        break;
      }
    }

    this.record(selected, event, metadata);
    return selected;
  }

  chooseById(id, event = 'manual') {
    const selected = ACTION_BY_ID.get(id) ?? null;
    if (selected) this.record(selected, event, {});
    return selected;
  }

  record(action, event, metadata) {
    const now = this.now();
    this.cooldowns.set(action.id, now);
    this.recent.push(action.id);
    if (this.recent.length > 12) this.recent.shift();

    this.state.energy = Math.min(1, Math.max(0, this.state.energy + action.energy));
    this.state.affection = Math.min(1, Math.max(0, this.state.affection + action.affection));
    this.state.annoyance = Math.min(1, Math.max(0, this.state.annoyance + action.annoyance));

    if (event === 'single' || event === 'double' || event === 'right') {
      const rapid = now - this.lastInteractionAt < 0.72;
      this.state.annoyance = Math.min(1, this.state.annoyance + (rapid ? 0.035 : -0.012));
      this.state.curiosity = Math.min(1, this.state.curiosity + 0.02);
      this.lastInteractionAt = now;
      this.nextIdleAt = now + range(this.random, 8, 16);
    }

    if (metadata.releaseSpeed > 1200) this.state.annoyance = Math.min(1, this.state.annoyance + 0.08);
  }

  tick({ dt, canAct, wanderEnabled, reducedMotion }) {
    this.updateMood(dt);
    const now = this.now();
    if (!canAct || this.state.sleeping) return null;

    if (wanderEnabled && !reducedMotion && now >= this.nextWanderAt && this.state.energy > 0.24) {
      this.nextWanderAt = now + range(this.random, 28, 52);
      this.nextIdleAt = now + range(this.random, 9, 16);
      return this.chooseById(choose(this.random, ['walk_left', 'walk_right']), 'wander');
    }

    if (now >= this.nextIdleAt) {
      this.nextIdleAt = now + range(this.random, 11, 23);
      return this.choose('idle', 'any');
    }
    return null;
  }
}
