const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petAPI', {
  setIgnoreMouse: (value) => ipcRenderer.send('pet:set-ignore-mouse', Boolean(value)),
  beginDrag: (screenX, screenY) => ipcRenderer.send('pet:begin-drag', { screenX, screenY }),
  drag: (screenX, screenY) => ipcRenderer.send('pet:drag', { screenX, screenY }),
  endDrag: () => ipcRenderer.send('pet:end-drag'),
  nudgeWindow: (dx, dy = 0) => ipcRenderer.send('pet:nudge-window', { dx, dy }),
  getEnvironment: () => ipcRenderer.invoke('pet:get-environment'),
  getSettings: () => ipcRenderer.invoke('pet:get-settings'),
  updateSettings: (patch) => ipcRenderer.invoke('pet:update-settings', patch),
  command: (command) => ipcRenderer.send('pet:command', command),
  onSettingsChanged: (callback) => {
    const listener = (_event, settings) => callback(settings);
    ipcRenderer.on('pet:settings-changed', listener);
    return () => ipcRenderer.removeListener('pet:settings-changed', listener);
  }
});
