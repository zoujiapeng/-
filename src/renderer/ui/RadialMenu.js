export class RadialMenu {
  constructor(element, onAction) {
    this.element = element;
    this.onAction = onAction;
    this.opened = false;
    this.items = [
      { id: 'play', label: '玩耍', glyph: '✦', angle: -90 },
      { id: 'sleep', label: '睡觉', glyph: '◐', angle: -30 },
      { id: 'wander', label: '散步', glyph: '↝', angle: 30 },
      { id: 'settings', label: '设置', glyph: '⌁', angle: 90 },
      { id: 'hide', label: '隐藏', glyph: '—', angle: 150 },
      { id: 'quit', label: '退出', glyph: '×', angle: 210 }
    ];
    this.render();
  }

  render() {
    this.element.innerHTML = '';
    for (const item of this.items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'radial-item';
      button.dataset.action = item.id;
      const radius = 92;
      const radians = (item.angle * Math.PI) / 180;
      button.style.setProperty('--x', `${Math.cos(radians) * radius}px`);
      button.style.setProperty('--y', `${Math.sin(radians) * radius}px`);
      button.innerHTML = `<span class="radial-glyph">${item.glyph}</span><span class="radial-label">${item.label}</span>`;
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        this.onAction(item.id);
      });
      this.element.appendChild(button);
    }
    const center = document.createElement('div');
    center.className = 'radial-center';
    center.textContent = 'KURO';
    this.element.appendChild(center);
  }

  show(x, y) {
    const margin = 118;
    const safeX = Math.min(window.innerWidth - margin, Math.max(margin, x));
    const safeY = Math.min(window.innerHeight - margin, Math.max(margin, y));
    this.element.style.left = `${safeX}px`;
    this.element.style.top = `${safeY}px`;
    this.element.classList.add('is-open');
    this.opened = true;
  }

  hide() {
    this.element.classList.remove('is-open');
    this.opened = false;
  }

  isOpen() {
    return this.opened;
  }
}
