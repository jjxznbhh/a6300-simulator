'use strict';
// 屏幕模式管理 + 取景/回放渲染 + 拍摄参数状态
(function () {
  const css = `
    .lv-scene { position:absolute; inset:0; overflow:hidden; background:#000; }
    .lv-sky { position:absolute; inset:0; background:linear-gradient(180deg,#7fb6e6 0%,#cfe6f5 45%,#e9d9b8 72%,#8a7a5c 100%); }
    .lv-sun { position:absolute; top:12%; right:15%; width:74px; height:74px; border-radius:50%;
      background:radial-gradient(circle,#fff8da 0%,#ffeaa2 55%,rgba(255,234,162,0) 100%); }
    .lv-mountain { position:absolute; bottom:30%; opacity:.9; }
    .lv-m1 { left:-10%; width:72%; height:48%; background:linear-gradient(160deg,#5d6e54 0%,#3a4736 100%);
      clip-path:polygon(0 100%,24% 22%,42% 58%,60% 8%,100% 100%); }
    .lv-m2 { right:-10%; width:62%; height:40%; background:linear-gradient(200deg,#6d7c5f 0%,#44523f 100%);
      clip-path:polygon(30% 100%,60% 12%,100% 100%); }
    .lv-ground { position:absolute; bottom:0; left:0; right:0; height:30%;
      background:linear-gradient(180deg,#74835f 0%,#37412c 100%); }
    .lv-focus { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%);
      width:190px; height:130px; border:2px solid rgba(130,230,130,.95); }
    .lv-focus::before,.lv-focus::after { content:""; position:absolute; left:50%; width:26px; height:2px;
      transform:translateX(-50%); background:rgba(130,230,130,.95); }
    .lv-focus::before { top:-3px; } .lv-focus::after { bottom:-3px; }
    .lv-corner { position:absolute; width:16px; height:16px; border:2px solid rgba(130,230,130,.95); }
    .lv-c1 { left:50%; top:50%; transform:translate(-50%,-50%) translate(-95px,-65px); border-right:none; border-bottom:none; }
    .lv-c2 { left:50%; top:50%; transform:translate(-50%,-50%) translate(95px,-65px); border-left:none; border-bottom:none; }
    .lv-c3 { left:50%; top:50%; transform:translate(-50%,-50%) translate(-95px,65px); border-right:none; border-top:none; }
    .lv-c4 { left:50%; top:50%; transform:translate(-50%,-50%) translate(95px,65px); border-left:none; border-top:none; }
    .lv-hud { position:absolute; left:0; right:0; padding:8px 12px; display:flex; justify-content:space-between;
      font-family:"Cascadia Code",Consolas,monospace; font-size:15px; color:#fff; text-shadow:0 1px 2px rgba(0,0,0,.9); }
    .lv-hud.top { top:0; }
    .lv-hud.bottom { bottom:0; align-items:flex-end; }
    .lv-pill { background:rgba(0,0,0,.5); padding:3px 9px; border-radius:5px; }
    .lv-pill.big { font-size:17px; font-weight:700; }
    .pb-wrap { position:absolute; inset:0; background:#0c0c10; color:#e8e8ee; }
    .pb-img { position:absolute; inset:12% 8% 28% 8%; border-radius:4px; overflow:hidden;
      background:linear-gradient(160deg,#7fb6e6 0%,#e9d9b8 60%,#6f7d5a 100%); }
    .pb-info { position:absolute; bottom:0; left:0; right:0; padding:12px 16px; display:flex;
      justify-content:space-between; font-family:"Cascadia Code",Consolas,monospace; font-size:14px; }
    .pb-count { position:absolute; top:8px; left:16px; font-size:13px; color:#ccc; }
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  window.camState = {
    mode: 'M',
    shutterIndex: 5,
    aperture: 'F2.8',
    iso: 'ISO 400',
    ev: '±0',
    battery: 82,
    shotsLeft: 1420
  };

  const SHUTTERS = ['1/4000','1/2000','1/1000','1/500','1/250','1/125','1/60','1/30','1/15','1/8','1/4','1/2','1"'];
  const APERTURES = ['F1.8','F2.0','F2.8','F3.5','F4.0','F5.6','F8.0','F11','F16','F22'];
  const ISOS = ['ISO 100','ISO 200','ISO 400','ISO 800','ISO 1600','ISO 3200','ISO 6400','ISO 12800','ISO 25600'];
  const EVS = ['-3','-2','-1','±0','+1','+2','+3'];
  const MODES = ['M','A','S','P','AUTO'];

  const $ = (id) => document.getElementById(id);

  function liveviewHtml() {
    const s = window.camState;
    return `
      <div class="lv-scene">
        <div class="lv-sky"></div><div class="lv-sun"></div>
        <div class="lv-mountain lv-m1"></div><div class="lv-mountain lv-m2"></div>
        <div class="lv-ground"></div>
        <div class="lv-focus"></div>
        <div class="lv-corner lv-c1"></div><div class="lv-corner lv-c2"></div>
        <div class="lv-corner lv-c3"></div><div class="lv-corner lv-c4"></div>
      </div>
      <div class="lv-hud top">
        <span class="lv-pill">${s.mode}</span>
        <span class="lv-pill">🔋 ${s.battery}%</span>
      </div>
      <div class="lv-hud bottom">
        <span class="lv-pill big">${SHUTTERS[s.shutterIndex]}</span>
        <span class="lv-pill big">${s.aperture}</span>
        <span class="lv-pill big">${s.iso}</span>
        <span class="lv-pill">${s.ev}EV · ${s.shotsLeft}</span>
      </div>`;
  }

  function playbackHtml() {
    const s = window.camState;
    return `
      <div class="pb-wrap">
        <div class="pb-count">📷 DSC00042.ARW · 1/42</div>
        <div class="pb-img"></div>
        <div class="pb-info">
          <span>${SHUTTERS[s.shutterIndex]} · ${s.aperture} · ${s.iso}</span>
          <span>24M 3:2</span>
        </div>
      </div>`;
  }

  const Screen = {
    current: 'liveview',
    setMode(mode) {
      this.current = mode;
      document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
      const el = $('screen-' + mode);
      if (el) el.classList.add('active');
      document.querySelectorAll('#modeTabs button').forEach(b => {
        b.classList.toggle('active', b.dataset.mode === mode);
      });
      if (mode === 'liveview') this.renderLiveview();
      else if (mode === 'playback') this.renderPlayback();
      else if (mode === 'menu') window.Menu && window.Menu.render();
      else if (mode === 'app') window.Sandbox && window.Sandbox.focus();
    },
    renderLiveview() { $('screen-liveview').innerHTML = liveviewHtml(); },
    renderPlayback() { $('screen-playback').innerHTML = playbackHtml(); },
    cycleShutter(dir) {
      const s = window.camState;
      s.shutterIndex = (s.shutterIndex + (dir || 1) + SHUTTERS.length) % SHUTTERS.length;
      $('shutterVal').textContent = SHUTTERS[s.shutterIndex];
      if (this.current === 'liveview') this.renderLiveview();
      if (this.current === 'playback') this.renderPlayback();
    },
    cycleEv() {
      const s = window.camState;
      const i = EVS.indexOf(s.ev);
      s.ev = EVS[(i + 1 + EVS.length) % EVS.length];
      $('evVal').textContent = s.ev;
      if (this.current === 'liveview') this.renderLiveview();
    },
    cycleMode() {
      const s = window.camState;
      s.mode = MODES[(MODES.indexOf(s.mode) + 1) % MODES.length];
      $('modeDialVal').textContent = s.mode;
      if (this.current === 'liveview') this.renderLiveview();
    },
    setIso(v) {
      window.camState.iso = v;
      if (this.current === 'liveview') this.renderLiveview();
      if (this.current === 'playback') this.renderPlayback();
    },
    setAperture(v) {
      window.camState.aperture = v;
      if (this.current === 'liveview') this.renderLiveview();
      if (this.current === 'playback') this.renderPlayback();
    },
    setShutterLabel(v) {
      const i = SHUTTERS.indexOf(v);
      if (i >= 0) window.camState.shutterIndex = i;
      $('shutterVal').textContent = v;
      if (this.current === 'liveview') this.renderLiveview();
      if (this.current === 'playback') this.renderPlayback();
    }
  };

  window.Screen = Screen;
  window.SHUTTERS = SHUTTERS;
  window.APERTURES = APERTURES;
  window.ISOS = ISOS;
})();
