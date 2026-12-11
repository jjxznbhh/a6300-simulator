'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const http = require('http');
const path = require('path');

let win = null;

const vcam = {
  running: false,
  port: 8765,
  fps: 10,
  server: null,
  timer: null,
  latestFrame: null
};

function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 880,
    minWidth: 940,
    minHeight: 700,
    title: 'a6300 DevDeck — 索尼 a6300 开发辅助模拟器',
    backgroundColor: '#15151a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.on('closed', () => {
    stopVirtualCamera();
    win = null;
  });
}

function startVirtualCamera() {
  return new Promise((resolve) => {
    if (vcam.running) return resolve({ running: true, port: vcam.port });
    vcam.latestFrame = null;

    const tick = () => {
      if (!win || win.isDestroyed()) return;
      win.webContents.capturePage().then((img) => {
        vcam.latestFrame = img.toJPEG(80);
      }).catch(() => {});
    };
    tick();
    vcam.timer = setInterval(tick, Math.round(1000 / vcam.fps));

    vcam.server = http.createServer((req, res) => {
      if (req.url === '/camera') {
        res.writeHead(200, {
          'Content-Type': 'multipart/x-mixed-replace; boundary=devdeck-frame',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
          Expires: '0'
        });
        const id = setInterval(() => {
          const frame = vcam.latestFrame;
          if (frame) {
            res.write('--devdeck-frame\r\n');
            res.write('Content-Type: image/jpeg\r\n');
            res.write('Content-Length: ' + frame.length + '\r\n\r\n');
            res.write(frame);
            res.write('\r\n');
          }
        }, Math.round(1000 / vcam.fps));
        req.on('close', () => clearInterval(id));
      } else if (req.url === '/snapshot.jpg' || req.url === '/snapshot') {
        res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-cache' });
        res.end(vcam.latestFrame || Buffer.alloc(0));
      } else {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!doctype html><html><body style="background:#000;margin:0"><img src="/camera" style="width:100%"></body></html>');
      }
    });

    vcam.server.once('error', (err) => {
      if (vcam.timer) { clearInterval(vcam.timer); vcam.timer = null; }
      vcam.server = null;
      vcam.running = false;
      resolve({ running: false, error: err.code || String(err), port: vcam.port });
    });

    vcam.server.listen(vcam.port, '127.0.0.1', () => {
      vcam.running = true;
      resolve({ running: true, port: vcam.port });
    });
  });
}

function stopVirtualCamera() {
  if (vcam.timer) { clearInterval(vcam.timer); vcam.timer = null; }
  if (vcam.server) { try { vcam.server.close(); } catch (e) {} vcam.server = null; }
  vcam.running = false;
  vcam.latestFrame = null;
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// 选择 App 的入口 HTML 文件，返回绝对路径（渲染层再转 file:// URL 加载）
ipcMain.handle('pick-app-html', async () => {
  const res = await dialog.showOpenDialog(win, {
    title: '选择 App 的入口 HTML 文件',
    filters: [{ name: 'HTML', extensions: ['html', 'htm'] }],
    properties: ['openFile']
  });
  if (res.canceled || !res.filePaths.length) return null;
  return res.filePaths[0];
});

// 打开外部链接（仅允许 http/https）
ipcMain.handle('open-external', (_e, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
    shell.openExternal(url);
  }
});

// 虚拟摄像头：把窗口画面以 MJPEG 流输出到本地端口
ipcMain.handle('vcam-start', () => startVirtualCamera());
ipcMain.handle('vcam-stop', () => { stopVirtualCamera(); return { running: false }; });
ipcMain.handle('vcam-status', () => ({ running: vcam.running, port: vcam.port }));
