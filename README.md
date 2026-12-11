# a6300 DevDeck — 索尼 a6300 应用开发辅助模拟器

一个 Electron 桌面应用，用于辅助开发「可写入索尼 a6300 的软件」。它在电脑上仿真 a6300 的
机身背面（LCD 屏 + 按键）、菜单系统，并提供一个 App 运行沙箱，让你无需反复连接相机就能
快速验证 UI 与按键交互逻辑。

## 背景：什么软件能装进 a6300

- 官方 PlayMemories Camera Apps（HTML5/JS）商店已停止服务。
- 社区逆向方案 [openmemories](https://github.com/ma1co/Sony-PMCA-RE) 可以把自定义
  **Android App（兼容 Android 2.3.7，打包成 `.spk` 文件）** 安装到支持 PMCA 的相机上。
- App 通过 [OpenMemories: Framework](https://github.com/ma1co/OpenMemories-Framework)
  调用索尼相机专属 API（设备信息、显示管理、媒体、拍摄等）。

本模拟器的「App 运行沙箱」用 **HTML + JavaScript 桩 API** 模拟这套环境：先在这里把
UI / 按键映射 / 交互流程跑通，再移植为真正的 Android 工程。桩 API 与
OpenMemories: Framework 的类一一对应，命名保持相近。

## 快速开始

```bash
cd a6300-simulator

# 安装依赖（国内网络建议使用 Electron 镜像）
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm install

# 启动
npm start
```

## 界面说明

- 左侧是 a6300 机身背面仿真：LCD 屏 + 全部按键。用鼠标点击按键即可交互。
- 屏幕顶部可切换四种屏幕模式：
  - **取景（Live View）**：模拟拍摄画面与快门/光圈/ISO/曝光参数叠加。
  - **菜单（MENU）**：仿真 a6300 菜单层级，用方向键 + OK 浏览。
  - **应用（App）**：加载并运行 App，按键事件会转发给 App。
  - **回放（Playback）**：模拟照片回放。
- 右侧面板：按键事件日志、App 加载器、开发文档（设备兼容表 / 开源 App 清单 / 桩 API 参考）。

## 按键映射（真实 → 模拟）

| 真实相机按键 | 沙箱中的按键事件 |
| ------------ | ---------------- |
| MENU / 回放 / 删除 | `menu` / `play` / `delete`（删除 = Back 键） |
| 控制转盘上/下/左/右 | `up` / `down` / `left` / `right` |
| 控制转盘中央 | `ok` |
| 快门半按 / 全按 | `shutter_half` / `shutter_full` |
| Fn / C1 / C2 / AEL / MOVIE | `fn` / `c1` / `c2` / `ael` / `movie` |

## 加载你自己的 App

1. 在沙箱侧栏点「选择 HTML 入口」，选 App 的 `index.html`；或输入一个 http(s) URL。
2. 在 App 的 HTML 里引入桩脚本（相对路径，复制本仓库 `renderer/openmemories-stub.js`）：

   ```html
   <script src="openmemories-stub.js"></script>
   ```

3. 在 App 内即可调用 `window.OpenMemories`（见「桩 API 参考」），并监听按键事件：

   ```js
   window.addEventListener('devdeck:key', (e) => {
     console.log('按键:', e.detail.key, e.detail.state);
   });
   ```

## 目录结构

```
a6300-simulator/
├── main.js                 # Electron 主进程
├── preload.js              # 预加载脚本（暴露受限 IPC）
├── package.json
├── renderer/
│   ├── index.html          # 主界面（机身仿真）
│   ├── openmemories-stub.js# App 沙箱的 OpenMemories 桩 API（供 App 引入）
│   ├── styles/main.css     # 样式
│   ├── js/                 # 机身 / 屏幕 / 菜单 / 沙箱 / 文档逻辑
│   └── apps/demo/index.html# 内置示例 App
└── README.md
```

## 真实部署到相机（本模拟器之外）

1. 用 Android Studio 建立兼容 Android 2.3.7 的工程，依赖 OpenMemories-Framework。
2. 构建 APK 后改名为 `.spk`。
3. 用 [Sony-PMCA-RE](https://github.com/ma1co/Sony-PMCA-RE) 的 `pmca-gui` / `pmca-console`
   （App Installer 模式）通过 USB 安装到相机。
4. 支持机型见设备兼容表（模拟器内「文档」页），a6300 属于支持 PMCA 的 E 卡口机型。

## 免责声明

安装第三方应用到相机属于逆向社区行为，可能造成相机异常。请在真实操作前备份数据并了解风险。
本模拟器只做仿真，不连接、不改动真实相机。

## 项目状态

⚠️ 这是一个**半成品**项目，目前仅能作为索尼 a6300 应用开发的**辅助工具 / 模拟器**使用，
并非成熟产品。它不连接、不控制真实相机，也不能替代在真实相机上的运行验证。

欢迎大家一起来完善它：发现 bug、补充功能、提升机身与菜单仿真的还原度、接入更多开源相机
App 的演示版等，都可以通过 Issue 或 Pull Request 参与。
