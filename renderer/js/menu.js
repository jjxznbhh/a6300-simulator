'use strict';
// a6300 菜单系统仿真（数据驱动 + 方向键导航）
(function () {
  const css = `
    .menu-root { position:absolute; inset:0; display:flex; background:#141419; color:#e8e8ee; font-family:"Segoe UI","Microsoft YaHei",sans-serif; }
    .menu-tabs { width:66px; border-right:1px solid #2c2c34; display:flex; flex-direction:column; background:#1a1a20; flex:0 0 auto; }
    .menu-tab { width:100%; padding:13px 0 11px; text-align:center; font-size:19px; color:#6a6a78;
      border-left:3px solid transparent; cursor:default; }
    .menu-tab .tlabel { font-size:8px; display:block; margin-top:3px; letter-spacing:.5px; }
    .menu-tab.active { background:#26262f; color:#fff; border-left-color:#f5791f; }
    .menu-body { flex:1; display:flex; flex-direction:column; overflow:hidden; }
    .menu-breadcrumb { padding:9px 16px; font-size:12px; color:#9a9aa8; border-bottom:1px solid #2c2c34; flex:0 0 auto; }
    .menu-list { flex:1; overflow-y:auto; padding:6px 0; }
    .menu-item { padding:11px 18px; font-size:15px; border-bottom:1px solid #1e1e25;
      display:flex; justify-content:space-between; align-items:center; gap:10px; }
    .menu-item .mlabel { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .menu-item .mval { color:#7ea8d8; font-size:13px; white-space:nowrap; }
    .menu-item .marrow { color:#555; font-size:11px; }
    .menu-item.selected { background:#f5791f; color:#160a00; }
    .menu-item.selected .mval { color:#fff; }
    .menu-item.selected .marrow { color:#fff; }
    .menu-empty { padding:18px; color:#6a6a78; font-size:13px; }
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  // 菜单数据：value 为当前值；options 为数组时可进入子菜单选择
  const MENU_TABS = [
    {
      id: 'cam1', icon: '📷', label: '拍摄1',
      items: [
        { label: '影像尺寸', value: 'L:24M', options: ['L:24M', 'M:12M', 'S:6.0M'] },
        { label: '纵横比', value: '3:2', options: ['3:2', '16:9'] },
        { label: '影像质量', value: 'RAW+JPEG', options: ['RAW', 'RAW+JPEG', '精细', '标准'] },
        { label: '拍摄模式', value: '单张拍摄', options: ['单张拍摄', '连拍: Hi', '连拍: Lo', '自拍定时:10秒', '自拍定时:2秒'] },
        { label: '全景: 影像尺寸', value: '标准', options: ['标准', '宽'] }
      ]
    },
    {
      id: 'cam2', icon: '⚙️', label: '拍摄2',
      items: [
        { label: 'ISO', value: 'ISO 400', options: window.ISOS, onSet: (v) => window.Screen.setIso(v) },
        { label: '白平衡', value: '自动', options: ['自动', '日光', '阴影', '阴天', '白炽灯', '荧光灯'] },
        { label: '对焦模式', value: 'AF-C', options: ['AF-S', 'AF-C', 'DMF', 'MF'] },
        { label: '对焦区域', value: '广域', options: ['广域', '区', '中间', '自由点'] },
        { label: '测光模式', value: '多重', options: ['多重', '中心', '点测光'] },
        { label: '光圈', value: 'F2.8', options: window.APERTURES, onSet: (v) => window.Screen.setAperture(v) }
      ]
    },
    {
      id: 'network', icon: '📶', label: '网络',
      items: [
        { label: '发送到智能手机', value: '开', options: ['开', '关'] },
        { label: '在智能手机上控制', value: '开', options: ['开', '关'] },
        { label: 'Wi-Fi 设置', value: '' },
        { label: '飞行模式', value: '关', options: ['关', '开'] }
      ]
    },
    {
      id: 'play', icon: '▶️', label: '播放',
      items: [
        { label: '删除', value: '' },
        { label: '观看模式', value: '日期视窗', options: ['日期视窗', '文件夹视窗'] },
        { label: '幻灯片放映', value: '' },
        { label: '指定打印', value: '' }
      ]
    },
    {
      id: 'setup', icon: '🔧', label: '设置',
      items: [
        { label: '显示器亮度', value: '手动', options: ['手动', '晴朗天气'] },
        { label: '日期/时间设置', value: '' },
        { label: '语言', value: '简体中文' },
        { label: '格式化', value: '' },
        { label: '版本', value: 'Ver.1.00' }
      ]
    },
    {
      id: 'apps', icon: '📱', label: '应用程序',
      items: [
        { label: 'OpenMemories: Tweak', value: '已安装' },
        { label: 'PMCADemo', value: '已安装' },
        { label: 'Time-lapse', value: '已安装' },
        { label: 'Angle Shift', value: '已安装' },
        { label: '应用列表', value: '4 个' }
      ]
    }
  ];

  const Menu = {
    tabIndex: 0,
    itemIndex: 0,
    depth: 0,           // 0 主列表 / 1 子菜单
    subItems: null,     // 子菜单选项数组
    subIndex: 0,
    activeItem: null,

    tab() { return MENU_TABS[this.tabIndex]; },

    render() {
      const root = document.getElementById('screen-menu');
      const t = this.tab();
      const rows = (this.depth === 0 ? t.items : this.subItems) || [];
      const tabsHtml = MENU_TABS.map((tb, i) =>
        `<div class="menu-tab${i === this.tabIndex ? ' active' : ''}"><span>${tb.icon}</span><span class="tlabel">${tb.label}</span></div>`
      ).join('');

      const crumb = this.depth === 0 ? t.label : `${t.label} / ${this.activeItem.label}`;
      const listHtml = rows.length
        ? rows.map((it, i) => {
            let val = '', arrow = '';
            if (this.depth === 0) {
              if (it.options) { val = it.value; arrow = '›'; }
              else if (it.value) val = it.value;
            } else {
              val = it;
              if (it === this.activeItem.value) val += ' ✓';
            }
            const sel = i === (this.depth === 0 ? this.itemIndex : this.subIndex) ? ' selected' : '';
            return `<div class="menu-item${sel}"><span class="mlabel">${this.depth === 0 ? it.label : it}</span><span class="mval">${val}</span>${arrow ? `<span class="marrow">${arrow}</span>` : ''}</div>`;
          }).join('')
        : `<div class="menu-empty">（无下级选项，按 ◀ 返回）</div>`;

      root.innerHTML = `
        <div class="menu-root">
          <div class="menu-tabs">${tabsHtml}</div>
          <div class="menu-body">
            <div class="menu-breadcrumb">MENU — ${crumb}</div>
            <div class="menu-list">${listHtml}</div>
          </div>
        </div>`;
      this.scrollSelected();
    },

    scrollSelected() {
      const sel = document.querySelector('.menu-item.selected');
      if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
    },

    max() { return (this.depth === 0 ? this.tab().items.length : this.subItems.length) - 1; },

    up() { this.itemIndex = Math.max(0, this.itemIndex - 1); this.subIndex = Math.max(0, this.subIndex - 1); this.render(); },
    down() { this.itemIndex = Math.min(this.max(), this.itemIndex + 1); this.subIndex = Math.min(this.max(), this.subIndex + 1); this.render(); },

    left() {
      if (this.depth === 1) { this.depth = 0; this.subItems = null; this.render(); }
      else { this.tabIndex = (this.tabIndex - 1 + MENU_TABS.length) % MENU_TABS.length; this.itemIndex = 0; this.render(); }
    },
    right() { this.ok(); },

    ok() {
      if (this.depth === 0) {
        const item = this.tab().items[this.itemIndex];
        if (!item) return;
        if (item.options) {
          this.depth = 1; this.activeItem = item; this.subItems = item.options;
          this.subIndex = item.options.indexOf(item.value);
          if (this.subIndex < 0) this.subIndex = 0;
          this.render();
        }
      } else {
        const chosen = this.subItems[this.subIndex];
        const item = this.activeItem;
        item.value = chosen;
        if (item.onSet) item.onSet(chosen);
        this.depth = 0; this.subItems = null; this.render();
      }
    },

    handleKey(key) {
      switch (key) {
        case 'up': this.up(); return true;
        case 'down': this.down(); return true;
        case 'left': this.left(); return true;
        case 'right':
        case 'ok': this.ok(); return true;
        default: return false;
      }
    }
  };

  window.Menu = Menu;
})();
