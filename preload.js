'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('devdeck', {
  pickAppHtml: () => ipcRenderer.invoke('pick-app-html'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  vcamStart: () => ipcRenderer.invoke('vcam-start'),
  vcamStop: () => ipcRenderer.invoke('vcam-stop'),
  vcamStatus: () => ipcRenderer.invoke('vcam-status')
});
