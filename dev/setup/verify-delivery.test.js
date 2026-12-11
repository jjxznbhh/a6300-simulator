'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

test('交付物：启动脚本与快捷方式', () => {
  assert.ok(exists('启动模拟器.bat'), '启动模拟器.bat 应存在');
  assert.match(read('启动模拟器.bat'), /electron\.exe/, 'bat 应引用 electron.exe');
  const lnk = path.join(os.homedir(), 'Desktop', 'a6300 DevDeck.lnk');
  assert.ok(fs.existsSync(lnk), '桌面快捷方式应存在');
  assert.ok(exists('node_modules/electron/dist/electron.exe'), 'electron.exe 应存在');
});

test('交付物：虚拟摄像头功能已接入', () => {
  const main = read('main.js');
  assert.match(main, /vcam-start/, 'main.js 应有 vcam-start IPC');
  assert.match(main, /capturePage/, 'main.js 应有 capturePage 抓帧');
  assert.match(main, /multipart\/x-mixed-replace/, 'main.js 应有 MJPEG 流');
  assert.match(read('preload.js'), /vcamStart/, 'preload.js 应暴露 vcamStart');
  const idx = read('renderer/index.html');
  assert.match(idx, /btnVcamToggle/, 'index.html 应有虚拟摄像头开关');
});

test('交付物：4 个开源相机 App 已集成', () => {
  const apps = [
    ['timelapse', 'TimeLapse'],
    ['focusbracket', 'FocusBracket'],
    ['bettermanual', 'BetterManual'],
    ['multiexpo', 'MultiExpo']
  ];
  for (const [dir, name] of apps) {
    const p = `renderer/apps/${dir}/index.html`;
    assert.ok(exists(p), `${name} 演示版应存在: ${p}`);
    assert.match(read(p), /openmemories-stub\.js/, `${name} 应引入桩 API`);
    assert.match(read(p), /devdeck:key/, `${name} 应监听按键事件`);
  }
  assert.match(read('renderer/js/sandbox.js'), /loadMultiExpo/, 'sandbox 应包含 4 个 load 方法');
});
