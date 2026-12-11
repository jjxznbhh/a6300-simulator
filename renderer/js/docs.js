'use strict';
// 内置开发文档：设备兼容表 / 开源 App 清单 / 桩 API 参考
(function () {
  const DOCS = {
    compat: {
      html: () => `
        <h3>背景</h3>
        <p>可写入 a6300 的软件走 <b>openmemories</b> 逆向方案：把 <b>Android App（兼容 Android 2.3.7）</b>
        打包为 <code>.spk</code> 文件，通过 Sony-PMCA-RE 的 App Installer 安装；App 用
        OpenMemories: Framework 调用相机 API。</p>
        <h3>设备兼容（代表性）</h3>
        <table>
          <tr><th>机型</th><th>PMCA / App Installer</th><th>说明</th></tr>
          <tr><td>a6300 (ILCE-6300)</td><td class="tag-yes">✓ 支持</td><td><b>本模拟器目标机型</b></td></tr>
          <tr><td>a6000 (ILCE-6000)</td><td class="tag-yes">✓ 支持</td><td>社区最常用测试机</td></tr>
          <tr><td>a7 / a7R / a7S 二代</td><td class="tag-yes">✓ 支持</td><td>全画幅 E 卡口</td></tr>
          <tr><td>RX100 III / IV 等黑卡</td><td class="tag-yes">✓ 支持</td><td>部分支持 PMCA</td></tr>
          <tr><td>2018 后较新机型</td><td class="tag-no">✗ 不支持</td><td>固件移除 PMCA 入口</td></tr>
          <tr><td>CXD90045 / 90057 架构</td><td class="tag-no">✗ 不支持</td><td>固件签名，App Installer 不可用</td></tr>
        </table>
        <p>完整官方列表见 <a href="https://openmemories.readthedocs.io/devices.html">openmemories 设备列表</a>，
        以官方文档为准。</p>`
    },

    apps: {
      html: () => `
        <h3>开源 App 汇总</h3>
        <ul>
          <li><b>TimeLapse</b>（延时摄影，182★，作者用 a6300 实测）— <span class="tag-yes">已内置演示版</span>
            <a href="https://github.com/jonasjuffinger/TimeLapse">GitHub</a></li>
          <li><b>FocusBracket</b>（对焦包围，85★）— <span class="tag-yes">已内置演示版</span>
            <a href="https://github.com/obs1dium/FocusBracket">GitHub</a></li>
          <li><b>BetterManual</b>（手动模式，44★）— <span class="tag-yes">已内置演示版</span>
            <a href="https://github.com/obs1dium/BetterManual">GitHub</a></li>
          <li><b>MultiExpo</b>（多重曝光，a6500 测试）— <span class="tag-yes">已内置演示版</span>
            <a href="https://github.com/Globiii/multiexpo">GitHub</a></li>
          <li><b>OpenMemories: Tweak</b> — 调整隐藏设置、启动 telnet / adb。
            <a href="https://github.com/ma1co/OpenMemories-Tweak">GitHub</a></li>
          <li><b>PMCADemo</b> — 官方示例，演示拍摄 / 按键 / 属性 / 回放 / 安装。
            <a href="https://github.com/ma1co/PMCADemo">GitHub</a></li>
          <li><b>OpenMemories-AppList</b> — 社区 App 汇总列表。
            <a href="https://github.com/ma1co/OpenMemories-AppList">GitHub</a></li>
        </ul>
        <p>带「已内置演示版」的可直接在左侧「App 沙箱」一键加载，用 HTML 桩 API 模拟其 UI 与按键交互；真实刷机用 Sony-PMCA-RE 装 .spk。</p>
        <h3>安装到真实相机</h3>
        <p>1. 构建 APK 后改名为 <code>.spk</code>；</p>
        <p>2. 用 <a href="https://github.com/ma1co/Sony-PMCA-RE">Sony-PMCA-RE</a> 的
        <code>pmca-gui</code>「Install app」标签页通过 USB 安装；</p>
        <p>3. 或把 <code>.spk</code> 放入 SD 卡 <code>PMCADEMO</code> 目录，用相机内 PMCADemo 的 Install 功能安装。</p>
        <p class="tag-warn">⚠ 安装第三方应用属逆向社区行为，可能造成相机异常，请备份数据并了解风险。</p>`
    },

    api: {
      html: () => `
        <h3>window.OpenMemories（桩 API）</h3>
        <p>在 App 的 HTML 里引入 <code>openmemories-stub.js</code> 后即可调用，命名与真实
        OpenMemories-Framework 的 Java 类一一对应：</p>
        <ul>
          <li><code>deviceInfo.getModelName()</code> → <code>'ILCE-6300'</code></li>
          <li><code>deviceInfo.getSerialNumber()</code> → 模拟序列号</li>
          <li><code>deviceInfo.getFirmwareVersion()</code> → <code>'1.00'</code></li>
          <li><code>dateTime.getCurrentTime()</code> → <code>Date</code></li>
          <li><code>display.getActiveDisplayInfo()</code> → <code>{ width: 640, height: 480 }</code></li>
          <li><code>media.queryNewestImages(n)</code> → 模拟图片数组</li>
          <li><code>camera.takePicture()</code> → <code>Promise&lt;{filename, dateTaken}&gt;</code></li>
          <li><code>camera.startLiveView() / stopLiveView()</code></li>
          <li><code>properties.get(id)</code> → 模拟属性值（ISO / SHUTTER / APERTURE / EV / MODE / BATTERY）</li>
        </ul>
        <h3>按键事件</h3>
        <pre>window.addEventListener('devdeck:key', (e) =&gt; {
  const { key, state } = e.detail;  // key: up/down/left/right/ok/shutter_full/...
});</pre>
        <p>真实工程请参考 <a href="https://github.com/ma1co/OpenMemories-Framework">OpenMemories-Framework</a>。</p>`
    }
  };

  const Docs = {
    current: 'compat',
    render() {
      const el = document.getElementById('docContent');
      const d = DOCS[this.current] || DOCS.compat;
      el.innerHTML = d.html();
    }
  };

  window.Docs = Docs;
})();
