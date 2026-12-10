/* 飞冰互联 · 原生小程序高保真原型套件（与 mp.css 配套）
 * 写法：
 *   <div class="board" data-s="home">                     一组屏（一张配图）；#s=home 只显示它
 *     <div class="screen" data-cap="标题|说明">            一台手机 + 下方说明
 *       <div class="phone" data-head="white|brand|none" data-fg="black|white" data-title="首页" data-back data-tab="home|connect|customer|data|manage" data-tabs="home,customer,data,manage">
 *         <div class="body">…</div>
 *   <i data-i="shop"></i>                                   图标
 *   <div class="chart" data-line="1,3,2;2,4,3" data-x="12/1,12/2,12/3"></div>   折线图
 *   data-go="另一屏组 id"                                    交互浏览时点击跳转
 * 高保真（见 _mockups/FIDELITY.md）：
 *   <div class="phone" data-nav="custom" data-sb="light|dark">   自定义导航页（info-shell / nav-header 自己画头），状态栏 + 胶囊浮在上面
 *   <div class="phone" data-title="门店列表" data-home>           原生导航，左侧「回首页」圆钮（直接打开的页）；data-back 为返回箭头
 *   <div class="phone" data-head="brand" data-fg="black">         原生导航色 = json navigationBarBackgroundColor #13c2c2 / navigationBarTextStyle（默认 white）
 *   <div class="wx-modal">… / wx-as / wx-toast / wx-loading / wx-picker / wx-switch   微信系统界面，样式在 mp.css「微信系统界面」段
 *   <div class="r-line-chart" data-x="…" data-series='[…]' data-height="400">   components/line-chart 原样绘制
 *   机身变量：--status-h 50px · --nav-h 44px · --cnav-h 40px（自定义头的导航行高）· --head-h 90px（info-shell 头高）· --safe-bottom 34px · --vh
 */
(function () {
  const ICONS = {
    home: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z"/>',
    connect: '<circle cx="7" cy="12" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="17" cy="17" r="3"/><path d="m9.6 10.6 4.8-2.2M9.6 13.4l4.8 2.2"/>',
    customer: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
    data: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    manage: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5"/>',
    users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12 2.3 2.3 4.2-4.6"/>',
    tag: '<path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1.4 1.4 0 0 1 0 2l-6.1 6.1a1.4 1.4 0 0 1-2 0z"/><circle cx="8.2" cy="8.2" r="1.6"/>',
    brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2M3 12.5h18"/>',
    stream: '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 12h4l5-5.2M11.5 12l5 5.2"/>',
    task: '<rect x="4.5" y="4" width="15" height="17" rx="2"/><path d="M9 4V2.8h6V4M8.5 10.5l1.8 1.8 3.4-3.6M8.5 16h7"/>',
    poi: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    shop: '<path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16v.5a3 3 0 0 1-5.3 1.9A3 3 0 0 1 12 13a3 3 0 0 1-2.7-1.1A3 3 0 0 1 4 10zM5.5 13v7.5h13V13M10 20.5V16h4v4.5"/>',
    ip: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><path d="M13.5 13.5h2.5v2.5M20 13.5v6.5h-6.5M16.5 17h.1"/>',
    device: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="1.5"/><path d="M8.5 20h7M12 16v4"/>',
    product: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    trade: '<path d="M4 8h14.5l-3.5-3.5M20 16H5.5L9 19.5"/>',
    material: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    coupon: '<path d="M3.5 7.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v2.7a2 2 0 0 0 0 3.6v2.7a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-2.7a2 2 0 0 0 0-3.6z"/><path d="M14.5 6.5v11" stroke-dasharray="1.5 2"/>',
    relay: '<path d="M5 6.5h14M5 12h14M5 17.5h9"/><circle cx="18.5" cy="17.5" r="2"/>',
    guide: '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 0 1 4.6.9c0 1.6-2.3 2-2.3 3.6M12 17h.1"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    set: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.4l2 1.2M17.8 15.4l2 1.2M4.2 16.6l2-1.2M17.8 8.6l2-1.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
    chat: '<path d="M4 5.5h16v10.5H9l-5 4z"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
    chart: '<path d="M4 19 9.5 12l4 3.5L20 7"/><path d="M15.5 7H20v4.5"/>',
    star: '<path d="m12 4 2.4 5 5.3.6-4 3.7 1.1 5.4L12 16l-4.8 2.7 1.1-5.4-4-3.7 5.3-.6z"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16z"/>',
    filter: '<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/>',
    sort: '<path d="M8 4v16M4.5 7.5 8 4l3.5 3.5M16 20V4M12.5 16.5 16 20l3.5-3.5"/>',
    more: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    switch: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
    scan: '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15M4 12h16"/>',
    location: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    group: '<rect x="3.5" y="4.5" width="17" height="12" rx="2"/><path d="M8 20.5h8M7.5 10.5h.1M12 10.5h.1M16.5 10.5h.1"/>',
    layers: '<path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8z"/><path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  };
  const svg = (k, sw = 1.7, attrs = '') => `<svg class="ic" ${attrs} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ICONS.more}</svg>`;
  const TABS = { home: '首页', connect: '互联', customer: '客户', data: '数据', manage: '管理' };

  const CAPSULE = '<b class="cap-d"></b><b class="cap-s"></b><b class="cap-r"></b>';
  const SB = (light) => `<div class="sb${light ? ' light' : ''}"><span class="tm">9:41</span><i class="island"></i><span class="sig"><i class="w"></i><i class="b"></i></span></div>`;
  // 底栏 Tab：与 components/tab-bar + utils/tabs.js 一致（图标为 CDN 原图的本地副本，字节相同）
  const TAB_IMG = { home: 'tab-home', connect: 'tab-space', customer: 'tab-customer', data: 'tab-data', manage: 'tab-manager' };

  function chrome(ph) {
    const head = ph.dataset.head || 'white';
    const custom = ph.dataset.nav === 'custom';
    if (custom) {
      // navigationStyle: custom —— 页面自己画头（info-shell / nav-header），这里只浮一层状态栏 + 胶囊
      const over = document.createElement('div');
      over.className = 'chrome-over';
      const light = ph.dataset.sb ? ph.dataset.sb === 'light' : true;
      over.innerHTML = SB(light) + `<span class="capsule${ph.dataset.capsule === 'dark' ? ' dark' : ''}">${CAPSULE}</span>`;
      ph.prepend(over);
    } else {
      // 原生导航：底色 data-head（white | brand | none），字色 data-fg（black | white）= json 的 navigationBarTextStyle
      // 旧写法兼容：teal = brand + 黑字，tealw = brand + 白字
      const LEGACY = { teal: ['brand', 'black'], tealw: ['brand', 'white'] };
      const [bg, fg0] = LEGACY[head] || [head, ''];
      const fg = ph.dataset.fg || fg0 || (bg === 'brand' ? 'white' : 'black');
      const top = document.createElement('div');
      top.className = `head-${bg} fg-${fg}`;
      const light = ph.dataset.sb ? ph.dataset.sb === 'light' : fg === 'white';
      const lead = ph.hasAttribute('data-home') ? '<span class="home"></span>' : ph.hasAttribute('data-back') ? '<span class="back"></span>' : '';
      top.innerHTML = SB(light) + `<div class="nav"${bg === 'none' ? ' style="display:none"' : ''}>${lead}<span>${ph.dataset.title || ''}</span><span class="capsule${ph.dataset.capsule === 'dark' ? ' dark' : ''}">${CAPSULE}</span></div>`;
      ph.prepend(top);
    }
    if (ph.dataset.tab) {
      const list = (ph.dataset.tabs || 'home,connect,customer,data,manage').split(',');
      const bar = document.createElement('div');
      bar.className = 'tabbar';
      const base = (document.currentScript && document.currentScript.src || [...document.scripts].map((x) => x.src).find((x) => /_kit\/mp\.js/.test(x)) || '').replace(/mp\.js.*$/, 'img/');
      bar.innerHTML = list.map((k) => { const on = k === ph.dataset.tab; return `<a class="${on ? 'on' : ''}"><img src="${base}${TAB_IMG[k]}${on ? '-on' : ''}.png" alt=""><span>${TABS[k]}</span></a>`; }).join('');
      ph.append(bar);
    }
    const ind = document.createElement('div'); ind.className = 'home-ind'; ph.append(ind);
  }

  // components/line-chart 的 paint() 原样移植：<div class="r-line-chart" data-x="12/03,12/04" data-series='[{"name":"新增门店","data":[1,2]}]' data-height="400" data-legend="false"></div>
  const PALETTE = ['121,176,144', '106,188,246', '243,158,77', '130,134,233', '206,79,72'];
  const rgbOf = (s, i) => (typeof s.color === 'string' ? s.color : PALETTE[(s.color != null ? s.color : i) % PALETTE.length]);
  function niceMax(v) { if (v <= 4) return 4; const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
  function realLineChart(el) {
    const x = (el.dataset.x || '').split(',').filter(Boolean);
    const series = JSON.parse(el.dataset.series || '[]');
    const pw0 = (el.closest('.phone') || {}).offsetWidth || 375;
    const H = Math.floor((Number(el.dataset.height) || 400) * pw0 / 750 + 0.0001); // height 是 rpx，与 transformRPX 同样取整
    const legend = el.dataset.legend !== 'false';
    const isEmpty = !x.length || !series.some((s) => (s.data || []).some((v) => v != null && v !== ''));
    el.innerHTML = '<div class="chart"></div>';
    const box = el.firstChild;
    if (isEmpty) { box.innerHTML = `<div class="img empty" style="height:${H}px">${el.dataset.empty || '暂无数据'}</div>`; return; }
    const W = box.getBoundingClientRect().width || 327;
    const dpr = 3; const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const L = 36; const R = 12; const T = 12; const B = 24;
    const all = series.flatMap((s) => s.data || []).map(Number).filter((n) => !Number.isNaN(n));
    const max = niceMax(Math.max(0, ...all) * 1.1);
    const pw = W - L - R; const ph = H - T - B;
    ctx.font = '10px sans-serif'; ctx.fillStyle = '#999'; ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i += 1) { const y = T + ph - (ph * i) / 4; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(W - R, y); ctx.stroke(); ctx.fillText(String(Math.round((max * i) / 4)), L - 6, y); }
    const n = Math.max(x.length, ...series.map((s) => (s.data || []).length), 1);
    const hasBar = series.some((s) => s.type === 'bar');
    const step = hasBar ? pw / n : (n > 1 ? pw / (n - 1) : 0);
    const px = (i) => (hasBar ? L + step * (i + 0.5) : L + step * i);
    const py = (v) => T + ph - (ph * (Number(v) || 0)) / max;
    ctx.textBaseline = 'top';
    const every = Math.ceil(n / 6);
    x.forEach((raw, i) => { if (i % every !== 0 && i !== n - 1) return; ctx.textAlign = i === 0 && !hasBar ? 'left' : i === n - 1 && !hasBar ? 'right' : 'center'; ctx.fillText(String(raw), px(i), T + ph + 6); });
    series.forEach((s, si) => {
      const rgb = rgbOf(s, si); const data = (s.data || []).map(Number);
      if (s.type === 'bar') { const bw = Math.min(16, (step * 0.6) / series.length); ctx.fillStyle = `rgb(${rgb})`; data.forEach((v, i) => { const h = T + ph - py(v); ctx.fillRect(px(i) - (bw * series.length) / 2 + bw * si, py(v), bw - 1, h); }); return; }
      if (!data.length) return;
      const pts = data.map((v, i) => [px(i), py(v)]);
      const path = () => { ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i += 1) { const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i]; const cx = (x0 + x1) / 2; ctx.bezierCurveTo(cx, y0, cx, y1, x1, y1); } };
      const g = ctx.createLinearGradient(0, T, 0, T + ph); g.addColorStop(0, `rgba(${rgb},0.15)`); g.addColorStop(1, `rgba(${rgb},0.05)`);
      ctx.beginPath(); path(); ctx.lineTo(pts[pts.length - 1][0], T + ph); ctx.lineTo(pts[0][0], T + ph); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); path(); ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 2; ctx.stroke();
    });
    box.innerHTML = `<img class="img" mode="scaleToFill" style="height:${H}px" src="${cv.toDataURL('image/png')}">`
      + (legend && series.length ? `<div class="legend">${series.map((s, i) => `<div class="lg"><div class="dot" style="background:rgb(${rgbOf(s, i)})"></div><span>${s.name}</span></div>`).join('')}</div>` : '');
  }

  function chart(el) {
    const series = el.dataset.line.split(';').map((s) => s.split(',').map(Number));
    const xs = el.dataset.x ? el.dataset.x.split(',') : [];
    const W = 320, H = 150, L = 28, B = 20, T = 8;
    const max = Math.max(...series.flat()) * 1.15 || 1;
    const n = Math.max(...series.map((x) => x.length));
    const X = (i) => L + (W - L - 18) * (n === 1 ? 0 : i / (n - 1));
    const Y = (v) => T + (H - T - B) * (1 - v / max);
    const all = ['var(--chart1)', 'var(--chart2)', 'var(--chart3)', 'var(--chart4)', 'var(--chart5)'];
    const colors = el.dataset.c ? el.dataset.c.split(',').map((k) => all[+k - 1]) : all;
    let g = '';
    for (let k = 0; k <= 4; k++) { const y = T + (H - T - B) * k / 4; g += `<line x1="${L}" x2="${W}" y1="${y}" y2="${y}" stroke="#eee"/><text x="${L - 5}" y="${y + 3.5}" font-size="9" fill="#999" text-anchor="end">${Math.round(max * (1 - k / 4))}</text>`; }
    xs.forEach((x, i) => { const step = Math.ceil(xs.length / 6); if (i % step === 0 || i === xs.length - 1) g += `<text x="${X(i)}" y="${H - 5}" font-size="9" fill="#999" text-anchor="${i === xs.length - 1 ? "end" : i === 0 ? "start" : "middle"}">${x}</text>`; });
    const bars = el.dataset.type === 'bar';
    series.forEach((s, k) => {
      if (bars) { const bw = (W - L) / n / (series.length + 1.2); s.forEach((v, i) => { g += `<rect x="${X(i) - bw * series.length / 2 + bw * k}" y="${Y(v)}" width="${bw - 1}" height="${H - B - Y(v)}" rx="2" fill="${colors[k]}"/>`; }); return; }
      const d = s.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
      if (k === 0) g += `<path d="${d}L${X(n - 1)} ${H - B}L${L} ${H - B}Z" fill="${colors[0]}" opacity=".12"/>`;
      g += `<path d="${d}" fill="none" stroke="${colors[k]}" stroke-width="2" stroke-linejoin="round"/>`;
      s.forEach((v, i) => { g += `<circle cx="${X(i)}" cy="${Y(v)}" r="2.2" fill="#fff" stroke="${colors[k]}" stroke-width="1.5"/>`; });
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${g}</svg>`;
  }

  function route() {
    const m = location.hash.match(/s=([\w-]+)/);
    const boards = document.querySelectorAll('.board');
    boards.forEach((b) => { b.hidden = !!m && b.dataset.s !== m[1]; });
  }

  function init() {
    document.querySelectorAll('.phone').forEach(chrome);
    // 手写的胶囊（<span class="capsule"><i></i><u></u></span>）统一换成真实画法
    document.querySelectorAll('.capsule').forEach((c) => { if (!c.querySelector('b.cap-d')) c.insertAdjacentHTML('beforeend', CAPSULE); });
    document.querySelectorAll('.r-line-chart[data-series]').forEach(realLineChart);
    document.querySelectorAll('i[data-i]').forEach((i) => { i.outerHTML = svg(i.dataset.i, i.dataset.w || 1.7, i.getAttribute('style') ? `style="${i.getAttribute('style')}"` : ''); });
    document.querySelectorAll('.chart[data-line]').forEach(chart);
    document.querySelectorAll('.screen[data-cap]').forEach((s) => {
      const [t, d] = s.dataset.cap.split('|');
      const c = document.createElement('div'); c.className = 'cap'; c.innerHTML = `<b>${t}</b>${d || ''}`; s.append(c);
    });
    document.addEventListener('click', (e) => { const go = e.target.closest('[data-go]'); if (go) { location.hash = `s=${go.dataset.go}`; scrollTo(0, 0); } });
    addEventListener('hashchange', route);
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
