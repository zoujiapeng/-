const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SETTINGS = Object.freeze({
  scale: 1,
  motion: 1,
  wander: true,
  alwaysOnTop: true,
  startWithWindows: false,
  sound: false,
  reducedMotion: false,
  sleeping: false,
  petName: 'Kuro'
});

class SettingsStore {
  constructor(app) {
    this.filePath = path.join(app.getPath('userData'), 'settings.json');
    this.value = { ...DEFAULT_SETTINGS };
    this.load();
  }

  load() {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      this.value = { ...DEFAULT_SETTINGS, ...raw };
    } catch (error) {
      console.warn('Could not read settings:', error.message);
    }
  }

  get() {
    return { ...this.value };
  }

  patch(next) {
    const safe = {};
    if (typeof next.scale === 'number') safe.scale = Math.min(1.35, Math.max(0.7, next.scale));
    if (typeof next.motion === 'number') safe.motion = Math.min(1.5, Math.max(0.45, next.motion));
    for (const key of ['wander', 'alwaysOnTop', 'startWithWindows', 'sound', 'reducedMotion', 'sleeping']) {
      if (typeof next[key] === 'boolean') safe[key] = next[key];
    }
    if (typeof next.petName === 'string') safe.petName = next.petName.trim().slice(0, 24) || 'Kuro';
    this.value = { ...this.value, ...safe };
    this.save();
    return this.get();
  }

  save() {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.value, null, 2), 'utf8');
    } catch (error) {
      console.warn('Could not save settings:', error.message);
    }
  }
}

module.exports = { SettingsStore, DEFAULT_SETTINGS };
