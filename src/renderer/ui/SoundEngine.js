export class SoundEngine {
  constructor() {
    this.context = null;
    this.enabled = false;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.context) this.context = new AudioContext();
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    return this.context;
  }

  chirp(kind = 'soft') {
    const context = this.ensureContext();
    if (!context) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = kind === 'bright' ? 'sine' : 'triangle';
    oscillator.frequency.setValueAtTime(kind === 'bright' ? 520 : 280, now);
    oscillator.frequency.exponentialRampToValueAtTime(kind === 'bright' ? 880 : 420, now + 0.09);
    oscillator.frequency.exponentialRampToValueAtTime(kind === 'bright' ? 640 : 240, now + 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.25);
  }

  purr() {
    const context = this.ensureContext();
    if (!context) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(54, now);
    oscillator.frequency.linearRampToValueAtTime(62, now + 0.45);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.022, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.55);
  }
}
