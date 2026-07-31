export class Spring {
  constructor(value = 0, frequency = 8, damping = 0.82) {
    this.value = value;
    this.velocity = 0;
    this.target = value;
    this.frequency = frequency;
    this.damping = damping;
  }

  snap(value) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  step(dt) {
    const safeDt = Math.min(1 / 20, Math.max(0, dt));
    const omega = Math.PI * 2 * this.frequency;
    const stiffness = omega * omega;
    const dampingForce = 2 * this.damping * omega;
    const acceleration = stiffness * (this.target - this.value) - dampingForce * this.velocity;
    this.velocity += acceleration * safeDt;
    this.value += this.velocity * safeDt;
    return this.value;
  }
}

export class SpringBank {
  constructor(defaults, frequency = 7, damping = 0.84) {
    this.springs = new Map();
    for (const [key, value] of Object.entries(defaults)) {
      this.springs.set(key, new Spring(value, frequency, damping));
    }
  }

  setTargets(targets) {
    for (const [key, target] of Object.entries(targets)) {
      const spring = this.springs.get(key);
      if (spring && Number.isFinite(target)) spring.target = target;
    }
  }

  step(dt) {
    const result = {};
    for (const [key, spring] of this.springs) result[key] = spring.step(dt);
    return result;
  }

  snap(values) {
    for (const [key, value] of Object.entries(values)) this.springs.get(key)?.snap(value);
  }
}
