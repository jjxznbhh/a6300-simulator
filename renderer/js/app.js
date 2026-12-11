'use strict';
// 主入口：绑定机身按键、顶部拨盘、模式切换、日志、键盘快捷键
(function () {
  const css = `
    #lcd.capture-flash { animation: captureflash .18s ease; }
    @keyframes captureflash { 0%{filter:brightness(1)} 45%{filter:brightness(3.2)} 100%{filter:brightness(1)} }
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  const keyLog = document.getElementById('keyLog');
  const MAX_LOG = 80;

  function logLine(key, text) {
    const li = document.createElement('li');
    li.innerHTML = `<span class="k">${key}</span>${text ? ' · ' + text : ''}`;
    keyLog.prepend(li);
    const ph = keyLog.querySelector('.placeholder');
    if (ph) ph.remove();
    while (keyLog.children.length > MAX_LOG) keyLog.removeChild(keyLog.lastChild);
  }

  function flashCapture() {
    const lcd = document.getElementById('lcd');
    lcd.classList.remove('capture-flash');
    void lcd.offsetWidth;
    lcd.classList.add('capture-flash');
  }

  // 按键按下 → 视觉反馈 + 日志 + 按当前模式路由
  function pressKey(key, state) {
    const btn = document.querySelector(`.key[data-key="${key}"]`);
    if (btn) {
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 120);
    }

    const info = window.KEYMAP[key] || { label: key };
    logLine(key, `${info.label} · ${state}`);

    const mode = window.Screen.current;

    if (mode === 'menu') {
      if (key === 'menu') { window.Screen.setMode('liveview'); return; }
      if (key === 'play' || key === 'delete') { window.Screen.setMode('liveview'); return; }
      window.Menu.handleKey(key);
      return;
    }

    if (mode === 'app') {
      window.Sandbox.sendKey(key, state);   // 转发给 iframe 内的 App
      return;
    }

    if (mode === 'playback') {
      if (key === 'play' || key === 'delete' || key === 'menu') window.Screen.setMode('liveview');
      return;
    }

    // liveview
    if (key === 'menu') window.Screen.setMode('menu');
    else if (key === 'play') window.Screen.setMode('playback');
    else if (key === 'shutter_full') flashCapture();
    else if (key === 'shutter_half') logLine('__af', '🔍 对焦（模拟）');
    else if (key === 'movie') logLine('__rec', '⏺ 开始/停止录像（模拟）');
  }

  // 机身按键
  document.querySelectorAll('.key[data-key]').forEach((btn) => {
    btn.addEventListener('click', () => pressKey(btn.dataset.key, '按下'));
  });
  const shutter = document.querySelector('.key.shutter');
  if (shutter) {
    shutter.addEventListener('contextmenu', (e) => { e.preventDefault(); pressKey('shutter_half', '半按'); });
  }

  // 顶部拨盘
  document.querySelector('.control-dial').addEventListener('click', () => window.Screen.cycleShutter(1));
  document.querySelector('.control-dial').addEventListener('contextmenu', (e) => { e.preventDefault(); window.Screen.cycleShutter(-1); });
  document.querySelector('.ev-dial').addEventListener('click', () => window.Screen.cycleEv());
  document.querySelector('.mode-dial').addEventListener('click', () => window.Screen.cycleMode());

  // 模式 Tab
  document.querySelectorAll('#modeTabs button').forEach((b) => {
    b.addEventListener('click', () => window.Screen.setMode(b.dataset.mode));
  });

  // 沙箱按钮
  document.getElementById('btnLoadDemo').addEventListener('click', () => window.Sandbox.loadDemo());
  document.getElementById('btnLoadTimelapse').addEventListener('click', () => window.Sandbox.loadTimelapse());
  document.getElementById('btnLoadFocusBracket').addEventListener('click', () => window.Sandbox.loadFocusBracket());
  document.getElementById('btnLoadBetterManual').addEventListener('click', () => window.Sandbox.loadBetterManual());
  document.getElementById('btnLoadMultiExpo').addEventListener('click', () => window.Sandbox.loadMultiExpo());
  document.getElementById('btnPickHtml').addEventListener('click', () => window.Sandbox.pickFile());
  document.getElementById('btnLoadUrl').addEventListener('click', () => window.Sandbox.loadUrl());
  document.getElementById('appUrl').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') window.Sandbox.loadUrl();
  });

  // 虚拟摄像头
  const btnVcamToggle = document.getElementById('btnVcamToggle');
  const vcamStatus = document.getElementById('vcamStatus');
  let vcamOn = false;
  btnVcamToggle.addEventListener('click', async () => {
    if (!window.devdeck) {
      vcamStatus.textContent = '无法访问（preload 未加载）';
      vcamStatus.className = 'status err';
      return;
    }
    if (vcamOn) {
      await window.devdeck.vcamStop();
      vcamOn = false;
      btnVcamToggle.textContent = '开启虚拟摄像头';
      btnVcamToggle.classList.add('primary');
      vcamStatus.textContent = '未开启。';
      vcamStatus.className = 'status';
      document.getElementById('vcamUrlRow').style.display = 'none';
    } else {
      const r = await window.devdeck.vcamStart();
      if (r && r.running) {
        vcamOn = true;
        btnVcamToggle.textContent = '停止虚拟摄像头';
        btnVcamToggle.classList.remove('primary');
        vcamStatus.textContent = '运行中：http://127.0.0.1:' + r.port + '/camera';
        vcamStatus.className = 'status ok';
        document.getElementById('vcamUrl').value = 'http://127.0.0.1:' + r.port + '/camera';
        document.getElementById('vcamUrlRow').style.display = 'flex';
      } else {
        vcamStatus.textContent = '启动失败：' + ((r && r.error) || '未知错误');
        vcamStatus.className = 'status err';
      }
    }
  });
  document.getElementById('btnVcamCopy').addEventListener('click', () => {
    const u = document.getElementById('vcamUrl');
    u.select();
    try { document.execCommand('copy'); } catch (e) {}
  });

  // 文档 Tab + 外链
  document.querySelectorAll('#docsTabs button').forEach((b) => {
    b.addEventListener('click', () => {
      window.Docs.current = b.dataset.doc;
      window.Docs.render();
      document.querySelectorAll('#docsTabs button').forEach((x) => x.classList.toggle('active', x === b));
    });
  });
  document.getElementById('docContent').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a && a.href && window.devdeck) { e.preventDefault(); window.devdeck.openExternal(a.href); }
  });

  // 清空日志
  document.getElementById('btnClearLog').addEventListener('click', () => { keyLog.innerHTML = ''; });

  // 电脑键盘 → 相机按键映射
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    const map = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      Enter: 'ok', ' ': 'shutter_full', m: 'menu', M: 'menu', p: 'play', P: 'play',
      d: 'delete', D: 'delete', f: 'fn', F: 'fn'
    };
    const key = map[e.key];
    if (key) { e.preventDefault(); pressKey(key, '按下'); }
  });

  // 初始化
  window.Screen.setMode('liveview');
  window.Docs.render();
  window.Sandbox.ensureFrame();
})();
