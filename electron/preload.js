const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tactixDesktop', {
  isElectron: true,
  getVersion: () => ipcRenderer.invoke('get-app-version'),
  saveAsMp4: (arrayBuffer, filename) => ipcRenderer.invoke('save-as-mp4', arrayBuffer, filename)
});
