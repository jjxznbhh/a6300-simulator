'use strict';
// OpenMemories 桩 API（JavaScript 版）——供 App 在沙箱内使用。
// 命名与真实 OpenMemories-Framework 的 Java 类一一对应：
//   deviceInfo / dateTime / display / media / camera / properties
// 按键事件由父页面（沙箱）通过 postMessage 转发，这里转为 DOM 事件 'devdeck:key'。
(function () {
  const DEVICE = {
    modelName: 'ILCE-6300',
    serialNumber: '4294967',
    firmwareVersion: '1.00',
    modelCode: 0x12a0
  };

  function rand(n) { return Math.floor(Math.random() * n); }

  const api = {
    deviceInfo: {
      getModelName: () => DEVICE.modelName,
      getSerialNumber: () => DEVICE.serialNumber,
      getFirmwareVersion: () => DEVICE.firmwareVersion,
      getModelCode: () => DEVICE.modelCode
    },
    dateTime: {
      getCurrentTime: () => new Date()
    },
    display: {
      getActiveDisplayInfo: () => ({ width: 640, height: 480 }),
      getDisplays: () => [{ id: 0, width: 640, height: 480, active: true }]
    },
    media: {
      queryNewestImages: (count) => {
        const n = count || 10;
        const list = [];
        for (let i = 0; i < n; i++) {
          list.push({
            filename: 'DSC0' + (1000 + rand(9000)) + '.JPG',
            dateTaken: new Date(Date.now() - rand(7 * 86400000)),
            width: 6000,
            height: 4000
          });
        }
        return list;
      },
      queryNewestVideos: (count) => {
        const n = count || 5;
        return Array.from({ length: n }, (_, i) => ({
          filename: 'MAH0' + (1000 + i) + '.MP4',
          duration: 10 + rand(60)
        }));
      }
    },
    camera: {
      takePicture: () => new Promise((resolve) => {
        setTimeout(() => resolve({
          filename: 'DSC0' + (1000 + rand(9000)) + '.JPG',
          dateTaken: new Date()
        }), 250);
      }),
      startLiveView: () => ({ width: 640, height: 480 }),
      stopLiveView: () => {},
      isAvailable: () => true
    },
    properties: {
      get: (propId) => {
        const table = {
          ISO: 'ISO 400', SHUTTER: '1/125', APERTURE: 'F2.8',
          EV: '±0', MODE: 'M', BATTERY: 82
        };
        return table[propId] != null ? table[propId] : '--';
      },
      getISO: () => 'ISO 400',
      getShutter: () => '1/125',
      getAperture: () => 'F2.8'
    }
  };

  window.OpenMemories = api;

  // 接收沙箱转发的按键，转为 DOM 事件
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (d && d.type === 'devdeck:key') {
      window.dispatchEvent(new CustomEvent('devdeck:key', {
        detail: { key: d.key, state: d.state }
      }));
    }
  });

  // 通知父页面已就绪
  try { window.parent && window.parent.postMessage({ type: 'devdeck:ready' }, '*'); } catch (err) {}
})();
