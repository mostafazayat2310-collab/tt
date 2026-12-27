const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tactixDesktop', {
  isElectron: true,
  getVersion: () => ipcRenderer.invoke('get-app-version')
});
