const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('trendDesktop', {
  exec: (sql) => ipcRenderer.invoke('store', 'exec', sql),
  run: (sql, params) => ipcRenderer.invoke('store', 'run', sql, params),
  all: (sql, params) => ipcRenderer.invoke('store', 'all', sql, params),
});
