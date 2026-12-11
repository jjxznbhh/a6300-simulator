'use strict';
// App 运行沙箱：加载 HTML App（iframe），转发按键事件，显示状态
(function () {
  const css = `
    #screen-app { background:#000; }
    #screen-app iframe { width:100%; height:100%; border:0; background:#fff; display:block; }
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  const Sandbox = {
    loaded: false,
    source: '',

    frame() { return document.getElementById('appFrame'); },

    ensureFrame() {
      const app = document.getElementById('screen-app');
      if (!this.frame()) {
        app.innerHTML = '<iframe id="appFrame" title="App 沙箱"></iframe>';
      }
      return this.frame();
    },

    load(src, label) {
      this.ensureFrame();
      const f = this.frame();
      this.source = label || src;
      this.loaded = true;
      f.src = src;
      this.setStatus(`已加载：${this.source}`, 'ok');
      window.Screen.setMode('app');
    },

    loadDemo() {
      this.load('apps/demo/index.html', '内置示例 App');
    },

    loadTimelapse() {
      this.load('apps/timelapse/index.html', 'TimeLapse 演示（开源，作者用 a6300 实测）');
    },

    loadFocusBracket() {
      this.load('apps/focusbracket/index.html', 'FocusBracket 演示（对焦包围，obs1dium）');
    },

    loadBetterManual() {
      this.load('apps/bettermanual/index.html', 'BetterManual 演示（手动模式，obs1dium）');
    },

    loadMultiExpo() {
      this.load('apps/multiexpo/index.html', 'MultiExpo 演示（多重曝光，Globiii）');
    },

    async pickFile() {
      if (!window.devdeck) { this.setStatus('无法访问文件对话框（preload 未加载）', 'err'); return; }
      const p = await window.devdeck.pickAppHtml();
      if (!p) return;
      const url = 'file:///' + p.replace(/\\/g, '/');
      this.load(url, p);
    },

    loadUrl() {
      const input = document.getElementById('appUrl');
      const v = input.value.trim();
      if (!/^https?:\/\//i.test(v)) { this.setStatus('请输入 http(s):// 开头的 URL', 'err'); return; }
      this.load(v, v);
    },

    focus() { this.ensureFrame(); },

    // 把按键事件转发给 iframe 内的 App
    sendKey(key, state) {
      const f = this.frame();
      if (f && this.loaded) {
        try { f.contentWindow.postMessage({ type: 'devdeck:key', key, state }, '*'); }
        catch (err) { /* 忽略跨源发送失败 */ }
      }
    },

    setStatus(t, kind) {
      const el = document.getElementById('appStatus');
      if (!el) return;
      el.textContent = t;
      el.className = 'status ' + (kind || '');
    }
  };

  window.Sandbox = Sandbox;
})();
