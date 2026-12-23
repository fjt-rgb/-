/**
 * 轻量折线 / 柱状图，优先使用 Canvas 2D，异常时用普通视图绘制。
 * properties:
 *   x: string[]               横轴
 *   series: [{name, data:(number|null)[], color?:0..4|string, type?:'line'|'bar'}]
 *   height: number (rpx)
 *   emptyText: string        无数据（x 为空或全部序列无值）时的提示，默认「暂无数据」
 */
const PALETTE = ['121,176,144', '106,188,246', '243,158,77', '130,134,233', '206,79,72'];

/** 序列颜色：string 为 'r,g,b'；数字为调色板下标（0 也有效）；缺省按序号 */
const rgbOf = (s, i) => (typeof s.color === 'string' ? s.color : PALETTE[(s.color != null ? s.color : i) % PALETTE.length]);
const isValue = (v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(Number(v));

function niceMax(v) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * p;
}

function chartGeometry(x, series, width, height) {
  const left = 36;
  const bottom = height - 24;
  const plotWidth = width - left - 12;
  const plotHeight = bottom - 12;
  const all = series.flatMap((s) => s.data || []).filter(isValue).map(Number);
  const max = niceMax(Math.max(0, ...all) * 1.1);
  const n = Math.max(x.length, ...series.map((s) => (s.data || []).length), 1);
  const hasBar = series.some((s) => s.type === 'bar');
  const step = hasBar ? plotWidth / n : (n > 1 ? plotWidth / (n - 1) : 0);
  const px = (i) => left + step * (hasBar ? i + 0.5 : i);
  const py = (v) => bottom - (plotHeight * Number(v)) / max;
  const ticks = Array.from({ length: 5 }, (_, i) => ({ y: bottom - plotHeight * i / 4, label: Math.round(max * i / 4) }));
  const candidates = [];
  const every = Math.ceil(n / 6);
  x.forEach((raw, i) => {
    if (i % every !== 0 && i !== x.length - 1) return;
    const text = String(raw);
    const label = /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(5, 10) : text;
    const align = i === 0 && !hasBar ? 'left' : i === n - 1 && !hasBar ? 'right' : 'center';
    const anchor = px(i);
    // 两种绘制方式都使用 10px 字号，按字符估算标签占用范围。
    const textWidth = Array.from(label).reduce((sum, char) => sum + (char.charCodeAt(0) < 128 ? 6.5 : 10), 0);
    const start = anchor - (align === 'left' ? 0 : align === 'right' ? textWidth : textWidth / 2);
    candidates.push({ x: anchor, label, align, start, end: start + textWidth });
  });
  const labels = [];
  const last = candidates.pop();
  if (last) {
    let previousEnd = -Infinity;
    for (const candidate of candidates) {
      if (candidate.start >= previousEnd + 6 && candidate.end + 6 <= last.start) {
        labels.push(candidate);
        previousEnd = candidate.end;
      }
    }
    labels.push(last);
  }
  return { left, bottom, plotWidth, step, px, py, ticks, labels };
}

function viewPlot(x, series, width, height) {
  const { left, bottom, plotWidth, step, px, py, ticks, labels } = chartGeometry(x, series, width, height);
  const marks = [];
  function add(kind, x, y, width, height, rgb, angle = 0) {
    marks.push({ id: marks.length, kind, x, y, width, height, rgb, angle });
  }
  series.forEach((s, si) => {
    const rgb = rgbOf(s, si);
    const barWidth = Math.min(16, step * 0.6 / series.length);
    const values = s.data || [];
    values.forEach((value, i) => {
      if (!isValue(value)) return;
      const x = px(i);
      const y = py(value);
      if (s.type === 'bar') {
        add('bar', x + barWidth * (si - series.length / 2), Math.min(y, bottom), Math.max(1, barWidth - 1), Math.abs(bottom - y), rgb);
      } else if (i > 0 && isValue(values[i - 1])) {
        const prevX = px(i - 1);
        const prevY = py(values[i - 1]);
        const dx = x - prevX;
        const dy = y - prevY;
        add('line', prevX, prevY, Math.hypot(dx, dy), 2, rgb, Math.atan2(dy, dx) * 180 / Math.PI);
      } else if (!isValue(values[i + 1])) {
        add('point', x - 3, y - 3, 6, 6, rgb);
      }
    });
  });
  return { left, bottom, plotWidth, ticks, labels, marks };
}

function prefersViewPlot() {
  if (!wx.qy) return false;
  const device = (wx.getDeviceInfo ? wx.getDeviceInfo() : wx.getSystemInfoSync()) || {};
  // 企微桌面及开发者工具的 2.27.3 原生 Canvas 尺寸更新可能抛出 _getData 错误。
  return /^(devtools|win32|windows)$/i.test(device.platform) || /^windows/i.test(device.system);
}

Component({
  properties: {
    x: { type: Array, value: [] },
    series: { type: Array, value: [] },
    height: { type: Number, value: 400 },
    legend: { type: Boolean, value: true },
    emptyText: { type: String, value: '暂无数据' },
    showEmptyAxes: Boolean,
  },
  data: { src: '', cw: 0, legendItems: [], isEmpty: true, canvasEnabled: false, viewPlot: null, tip: null },
  observers: {
    'x, series, height, showEmptyAxes': function (x, series) {
      this.cancelRender();
      const isEmpty = !(x && x.length) || !(series || []).some((s) => (s.data || []).some(isValue));
      this.setData({
        isEmpty, src: '', viewPlot: null, tip: null,
        legendItems: (series || []).map((s, i) => ({ name: s.name, rgb: rgbOf(s, i) })),
      }, () => this.draw());
    },
  },
  lifetimes: {
    ready() {
      this.preferView = prefersViewPlot();
      this.chartReady = true;
      this.draw();
    },
    detached() { this.chartReady = false; this.cancelRender(); },
  },
  pageLifetimes: { show() { this.draw(); }, resize() { this.draw(); } },
  methods: {
    cancelRender() {
      if (this.currentRender) clearTimeout(this.currentRender.timeout);
      this.currentRender = null;
    },
    draw() {
      if (!this.chartReady) return;
      this.cancelRender();
      const render = this.currentRender = {};
      if (this.data.isEmpty) {
        if (this.data.showEmptyAxes && this.data.x.length) return this.drawWithViews(render);
        if (this.data.canvasEnabled) this.setData({ canvasEnabled: false });
        return;
      }
      if (this.preferView || !wx.canvasToTempFilePath) return this.drawWithViews(render);

      // 原生查询或导出可能没有回调，避免图表一直留白。
      render.timeout = setTimeout(() => this.drawWithViews(render), 1500);
      // 屏外 canvas 宽度跟随容器，转出的图片不拉伸
      try {
        this.createSelectorQuery().select('.plot').boundingClientRect((box) => {
          if (this.currentRender !== render || render.usingViews) return;
          const cw = box && box.width;
          if (!(cw > 48)) return this.drawWithViews(render);
          if (!this.data.canvasEnabled || cw !== this.data.cw) {
            this.setData({ canvasEnabled: true, cw }, () => this.paintNode(render));
          } else {
            this.paintNode(render);
          }
        }).exec();
      } catch (error) {
        this.drawWithViews(render);
      }
    },
    drawWithViews(render) {
      if (this.currentRender !== render || render.usingViews) return;
      clearTimeout(render.timeout);
      render.usingViews = true;
      // 容器在首次挂载或切 Tab 时可能还没有尺寸，先绘制，再按实测尺寸校正。
      const win = (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()) || {};
      const windowWidth = win.windowWidth || 375;
      const width = this.plotWidth || windowWidth;
      const height = Math.max(37, this.data.height * windowWidth / 750);
      this.setData({
        canvasEnabled: false, src: '', viewPlot: viewPlot(this.data.x, this.data.series, width, height),
      }, () => this.measureViewPlot(render, width, height));
    },
    measureViewPlot(render, width, height, retries = 2) {
      if (this.currentRender !== render) return;
      try {
        this.createSelectorQuery().select('.plot').boundingClientRect((box) => {
          if (this.currentRender !== render) return;
          if (!box || box.width <= 48 || box.height <= 36) {
            if (retries) render.timeout = setTimeout(() => this.measureViewPlot(render, width, height, retries - 1), 50);
            return;
          }
          this.plotWidth = box.width;
          if (box.width !== width || box.height !== height) {
            this.setData({ viewPlot: viewPlot(this.data.x, this.data.series, box.width, box.height) });
          }
        }).exec();
      } catch (error) { /* 保留按窗口尺寸绘制的图表。 */ }
    },
    paintNode(render) {
      if (this.currentRender !== render || render.usingViews) return;
      const fallback = () => this.drawWithViews(render);
      try {
        this.createSelectorQuery().select('#c').fields({ node: true, size: true }).exec((res) => {
          if (this.currentRender !== render || render.usingViews) return;
          const result = res && res[0];
          if (!result || !result.node || !(result.width > 48) || !(result.height > 36)) return fallback();
          try {
            const canvas = result.node;
            const dpr = (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()).pixelRatio || 2;
            canvas.width = result.width * dpr;
            canvas.height = result.height * dpr;
            const ctx = canvas.getContext('2d');
            if (!ctx) return fallback();
            ctx.scale(dpr, dpr);
            this.paint(ctx, result.width, result.height);
            // 导出图片避免原生 Canvas 在页面滚动时错位。
            wx.canvasToTempFilePath({
              canvas,
              success: (img) => {
                if (this.currentRender !== render || render.usingViews) return;
                if (!img || !img.tempFilePath) return fallback();
                clearTimeout(render.timeout);
                render.src = img.tempFilePath;
                this.setData({ src: render.src, viewPlot: null, canvasEnabled: false });
              },
              fail: fallback,
            }, this);
          } catch (error) {
            fallback();
          }
        });
      } catch (error) {
        fallback();
      }
    },
    onImageError(event) {
      const render = this.currentRender;
      if (render && render.src && event.currentTarget.dataset.src === render.src) this.drawWithViews(render);
    },
    /** 点击图表：就近取数据点，浮层显示各序列数值（旧版 echarts 的 tooltip 行为） */
    onPlotTap(event) {
      if (this.data.isEmpty) return;
      // 兼容 touch / tap 两种事件：优先 changedTouches，其次 touches，最后 detail 坐标
      const touch = (event.changedTouches && event.changedTouches[0]) || (event.touches && event.touches[0]) || null;
      const detail = event.detail || {};
      const pointX = touch ? touch.clientX : (detail.x === undefined ? null : detail.x);
      const pointY = touch ? touch.clientY : (detail.y === undefined ? null : detail.y);
      if (pointX === null || pointY === null) return;
      this.createSelectorQuery().select('.plot').boundingClientRect((rect) => {
        if (!rect || !(rect.width > 48)) return;
        // 只在绘图区内响应（图例、留白区点击不弹数值）
        if (pointY < rect.top || pointY > rect.bottom) return;
        const localX = pointX - rect.left;
        const { x, series } = this.data;
        const geo = chartGeometry(x, series, rect.width, rect.height);
        let index = -1;
        let best = Infinity;
        for (let i = 0; i < (x || []).length; i += 1) {
          const delta = Math.abs(geo.px(i) - localX);
          if (delta < best) { best = delta; index = i; }
        }
        if (index < 0) return;
        if (this.data.tip && this.data.tip.index === index) return this.setData({ tip: null }); // 再点一次收起
        const lines = (series || []).map((s, si) => ({ name: s.name, value: (s.data || [])[index], rgb: rgbOf(s, si) }))
          .filter((line) => isValue(line.value));
        if (!lines.length) return;
        const px = geo.px(index);
        const values = lines.map((line) => Number(line.value)).filter((v) => Number.isFinite(v));
        const top = Math.max(geo.py(Math.max(...values)) - 10, 4);
        this.setData({ tip: { index, left: Math.min(Math.max(px, 44), rect.width - 44), top, label: String(x[index] || ''), lines } });
      }).exec();
    },
    paint(ctx, W, H) {
      const { x, series } = this.data;
      ctx.clearRect(0, 0, W, H);
      const { left, bottom, plotWidth, step, px, py, ticks, labels } = chartGeometry(x, series, W, H);
      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#999';
      ctx.strokeStyle = '#eee';
      ctx.lineWidth = 1;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ticks.forEach(({ y, label }) => {
        ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(left + plotWidth, y); ctx.stroke();
        ctx.fillText(String(label), left - 6, y);
      });
      ctx.textBaseline = 'top';
      labels.forEach(({ x, label, align }) => {
        ctx.textAlign = align;
        ctx.fillText(label, x, bottom + 6);
      });
      series.forEach((s, si) => {
        const rgb = rgbOf(s, si);
        const data = s.data || [];
        if (s.type === 'bar') {
          const bw = Math.min(16, (step * 0.6) / series.length);
          ctx.fillStyle = `rgb(${rgb})`;
          data.forEach((v, i) => {
            if (!isValue(v)) return;
            const h = bottom - py(v);
            ctx.fillRect(px(i) - (bw * series.length) / 2 + bw * si, py(v), bw - 1, h);
          });
          return;
        }
        const g = ctx.createLinearGradient(0, 12, 0, bottom);
        g.addColorStop(0, `rgba(${rgb},0.15)`); g.addColorStop(1, `rgba(${rgb},0.05)`);
        let points = [];
        const paintSegment = () => {
          if (!points.length) return;
          const first = points[0];
          if (points.length === 1) {
            ctx.fillStyle = `rgb(${rgb})`;
            ctx.beginPath(); ctx.arc(first[0], first[1], 3, 0, 2 * Math.PI); ctx.fill();
            return;
          }
          const curve = () => {
            ctx.moveTo(first[0], first[1]);
            for (let i = 1; i < points.length; i += 1) {
              const [x0, y0] = points[i - 1];
              const [x1, y1] = points[i];
              const cx = (x0 + x1) / 2;
              ctx.bezierCurveTo(cx, y0, cx, y1, x1, y1);
            }
          };
          ctx.beginPath(); curve(); ctx.lineTo(points[points.length - 1][0], bottom); ctx.lineTo(first[0], bottom); ctx.closePath();
          ctx.fillStyle = g; ctx.fill();
          ctx.beginPath(); curve(); ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 2; ctx.stroke();
        };
        data.forEach((v, i) => {
          if (isValue(v)) points.push([px(i), py(v)]);
          else { paintSegment(); points = []; }
        });
        paintSegment();
      });
    },
  },
});
