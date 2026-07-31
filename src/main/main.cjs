const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage } = require('electron');
const path = require('node:path');
const { SettingsStore } = require('./settings.cjs');

const WINDOW_SIZE = 560;
const EDGE_MARGIN = 18;
const ROOT = path.resolve(__dirname, '../..');

let petWindow = null;
let tray = null;
let settingsStore = null;
let dragState = null;
let ignoreMouse = true;
let quitting = false;
let floatingPosition = null;

app.commandLine.appendSwitch('enable-transparent-visuals');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('force-color-profile', 'srgb');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

function makeTrayIcon() {
  return nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAC8ElEQVR4nO1bTUoDMRR+Fe8gCO5cCF5A6Ua6sV6jgrMQ8QjiEURctFCvoW7EjegFBBfuCoWeoq5S0jQ/L+8nM2XmW02nycv7vry8JDMZgA4dWo1eycb29g+W2LKL+ayIb6qN5BBOQUsQFaOSxF1ICyFqTJO4CykhRIyUJO6CK8QO14E6yUu0T1avbuI+UKIhWaE/GC4/31/XynHJ39xeB/97fHjimN4Qwee/DZRi/cFwRfjv94fkWIx0CFQxDo+OV9cx8gAEAWxgxKAQd4ERwiZtQ0QAgLAIBq4YEsRduEKESBukyAMgBTBjPtWgwcX5GaocBS9vH6hypkNSiTFrGsSEvCZ5rP2cPJUUICfja5OntJPyPyqAr3JI3VLkU+35/IuJQFoJUqdCbVD8CgqQCh27sdK972s3RT7Eh70XqIu8VPteAbCJrylDAeuHjxcrAjQWOxRw/NgQoIm7PEm4/Ng5YNuxsUzERkAs7MbjZ+/9qhph/SLZwO4e7eXxLtojBEJOu//HSEjYyAH5QYcdASmnQ7BJSNjIeX5gooAkAJb83df36vr+9MRbpqpGQRuY+saGQe4wUEuCtvO+39r1sWAJgOm51H2fjZz6MT8waP002AmgYTSUsGKJTLJ+DlgCxOZi19nYLMCpn/IjBdGFkAtuj2n0uAv2EOCob+pK2KBCJAKME9jpyOe0hA0KSJuh1P67rs0QAG4laG+GVHaDdYGyG2z9OkB1FrAxGU9X11fVJbucFDYiAHvIgPseXxqU8AcoOATs3pyMp2s97btXovcBAkNgMZ/1SjwcdUXQhi+6WRGQOwywvZrb+5zhGEyCWlFgyPl6XzPsQ7ktmvC2YU1ATX4G0SHQ9BmBSx4AkQNKndrWgugRmRhKR4FUeygBmjYUJELfAB0BTRFBkjxA5hCoWwRp8gDEw9LUV2hUUF55YVHstHiJs8Iqp8VToKwWpU+Lc6bq1n8x0n0zJGHERWu/GnPR2u8GQ2jil6Md2o5/h7SLqegGkdEAAAAASUVORK5CYII=');
}

function currentDisplayForBounds(bounds) {
  return screen.getDisplayNearestPoint({
    x: Math.round(bounds.x + bounds.width / 2),
    y: Math.round(bounds.y + bounds.height / 2)
  });
}

function clampPosition(x, y, width = WINDOW_SIZE, height = WINDOW_SIZE) {
  const cursor = screen.getCursorScreenPoint();
  const candidateCenter = { x: Math.round(x + width / 2), y: Math.round(y + height / 2) };
  const display = screen.getDisplayNearestPoint(Number.isFinite(candidateCenter.x) ? candidateCenter : cursor);
  const work = display.workArea;
  return {
    x: Math.round(Math.min(work.x + work.width - width + EDGE_MARGIN, Math.max(work.x - EDGE_MARGIN, x))),
    y: Math.round(Math.min(work.y + work.height - height + EDGE_MARGIN, Math.max(work.y - EDGE_MARGIN, y)))
  };
}

function defaultPosition() {
  const display = screen.getPrimaryDisplay();
  const work = display.workArea;
  return {
    x: Math.round(work.x + work.width - WINDOW_SIZE - 36),
    y: Math.round(work.y + work.height - WINDOW_SIZE + 24)
  };
}

function setWindowPosition(x, y) {
  if (!petWindow || petWindow.isDestroyed()) return;
  const bounds = petWindow.getBounds();
  const clamped = clampPosition(x, y, bounds.width, bounds.height);
  floatingPosition = { x: clamped.x, y: clamped.y };
  petWindow.setPosition(clamped.x, clamped.y, false);
}

function createPetWindow() {
  const position = defaultPosition();
  petWindow = new BrowserWindow({
    width: WINDOW_SIZE,
    height: WINDOW_SIZE,
    x: position.x,
    y: position.y,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    alwaysOnTop: settingsStore.get().alwaysOnTop,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    focusable: false,
    acceptFirstMouse: true,
    webPreferences: {
      preload: path.join(ROOT, 'src/preload/preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      spellcheck: false
    }
  });

  petWindow.setMenuBarVisibility(false);
  petWindow.setAlwaysOnTop(settingsStore.get().alwaysOnTop, 'screen-saver');
  petWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  petWindow.setIgnoreMouseEvents(true, { forward: true });
  ignoreMouse = true;
  floatingPosition = position;

  petWindow.loadFile(path.join(ROOT, 'dist/index.html'));
  petWindow.once('ready-to-show', () => petWindow.showInactive());
  petWindow.on('close', (event) => {
    if (!quitting) {
      event.preventDefault();
      petWindow.hide();
    }
  });
  petWindow.on('closed', () => { petWindow = null; });
}

function updateLoginItem(enabled) {
  app.setLoginItemSettings({ openAtLogin: enabled, path: process.execPath });
}

function rebuildTrayMenu() {
  if (!tray) return;
  const s = settingsStore.get();
  const menu = Menu.buildFromTemplate([
    {
      label: petWindow?.isVisible() ? '隐藏 Kuro' : '显示 Kuro',
      click: () => {
        if (!petWindow) return;
        if (petWindow.isVisible()) petWindow.hide();
        else petWindow.showInactive();
        rebuildTrayMenu();
      }
    },
    {
      label: s.sleeping ? '唤醒' : '睡觉',
      click: () => {
        const next = settingsStore.patch({ sleeping: !s.sleeping });
        petWindow?.webContents.send('pet:settings-changed', next);
        rebuildTrayMenu();
      }
    },
    { label: '回到右下角', click: () => setWindowPosition(defaultPosition().x, defaultPosition().y) },
    { type: 'separator' },
    {
      label: '始终置顶',
      type: 'checkbox',
      checked: s.alwaysOnTop,
      click: (item) => {
        const next = settingsStore.patch({ alwaysOnTop: item.checked });
        petWindow?.setAlwaysOnTop(next.alwaysOnTop, 'screen-saver');
        petWindow?.webContents.send('pet:settings-changed', next);
      }
    },
    {
      label: '开机启动',
      type: 'checkbox',
      checked: s.startWithWindows,
      click: (item) => {
        const next = settingsStore.patch({ startWithWindows: item.checked });
        updateLoginItem(next.startWithWindows);
        petWindow?.webContents.send('pet:settings-changed', next);
      }
    },
    { type: 'separator' },
    { label: '退出', click: () => { quitting = true; app.quit(); } }
  ]);
  tray.setContextMenu(menu);
}

function createTray() {
  tray = new Tray(makeTrayIcon().resize({ width: 24, height: 24 }));
  tray.setToolTip('Kuro Desk');
  tray.on('click', () => {
    if (!petWindow) return;
    if (petWindow.isVisible()) petWindow.hide();
    else petWindow.showInactive();
    rebuildTrayMenu();
  });
  rebuildTrayMenu();
}

function registerIpc() {
  ipcMain.on('pet:set-ignore-mouse', (_event, shouldIgnore) => {
    if (!petWindow || petWindow.isDestroyed()) return;
    const next = Boolean(shouldIgnore);
    if (next === ignoreMouse) return;
    ignoreMouse = next;
    petWindow.setIgnoreMouseEvents(next, { forward: true });
  });

  ipcMain.on('pet:begin-drag', (_event, payload) => {
    if (!petWindow) return;
    const [x, y] = petWindow.getPosition();
    dragState = {
      pointerX: Number(payload.screenX) || 0,
      pointerY: Number(payload.screenY) || 0,
      windowX: x,
      windowY: y
    };
  });

  ipcMain.on('pet:drag', (_event, payload) => {
    if (!petWindow || !dragState) return;
    const x = dragState.windowX + (Number(payload.screenX) - dragState.pointerX);
    const y = dragState.windowY + (Number(payload.screenY) - dragState.pointerY);
    setWindowPosition(x, y);
  });

  ipcMain.on('pet:end-drag', () => { dragState = null; });

  ipcMain.on('pet:nudge-window', (_event, payload) => {
    if (!petWindow || dragState) return;
    const [x, y] = petWindow.getPosition();
    setWindowPosition(x + Number(payload.dx || 0), y + Number(payload.dy || 0));
  });

  ipcMain.handle('pet:get-environment', () => {
    if (!petWindow) return null;
    const bounds = petWindow.getBounds();
    const display = currentDisplayForBounds(bounds);
    return {
      bounds,
      display: { id: display.id, scaleFactor: display.scaleFactor, workArea: display.workArea },
      cursor: screen.getCursorScreenPoint()
    };
  });

  ipcMain.handle('pet:get-settings', () => settingsStore.get());

  ipcMain.handle('pet:update-settings', (_event, patch) => {
    const next = settingsStore.patch(patch || {});
    if (petWindow) {
      petWindow.setAlwaysOnTop(next.alwaysOnTop, 'screen-saver');
      petWindow.webContents.send('pet:settings-changed', next);
    }
    updateLoginItem(next.startWithWindows);
    rebuildTrayMenu();
    return next;
  });

  ipcMain.on('pet:command', (_event, command) => {
    if (!petWindow) return;
    switch (command) {
      case 'hide': petWindow.hide(); rebuildTrayMenu(); break;
      case 'show': petWindow.showInactive(); rebuildTrayMenu(); break;
      case 'reset-position': {
        const pos = defaultPosition();
        setWindowPosition(pos.x, pos.y);
        break;
      }
      case 'quit': quitting = true; app.quit(); break;
      default: break;
    }
  });
}

app.on('second-instance', () => {
  if (petWindow) petWindow.showInactive();
});

app.whenReady().then(() => {
  settingsStore = new SettingsStore(app);
  updateLoginItem(settingsStore.get().startWithWindows);
  registerIpc();
  createPetWindow();
  createTray();
});

app.on('activate', () => {
  if (!petWindow) createPetWindow();
  else petWindow.showInactive();
});

app.on('window-all-closed', () => {});
app.on('before-quit', () => { quitting = true; });
