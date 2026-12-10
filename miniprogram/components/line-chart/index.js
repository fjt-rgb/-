/**
 * 轻量折线 / 柱状图（替代 echarts，canvas 2d，无第三方包）
 * properties:
 *   x: string[]               横轴
 *   series: [{name, data:number[], color?:0..4|string, type?:'line'|'bar'}]
 *   height: number (rpx)
 *   emptyText: string        无数据（x 为空或全部序列无值）时的提示，默认「暂无数据」
 */
const PALETTE = ['121,176,144', '106,188,246', '243,158,77', '130,134,233', '206,79,72'];

/** 序列颜色：string 为 'r,g,b'；数字为调色板下标（0 也有效）；缺省按序号 */
const rgbOf = (s, i) => (typeof s.color === 'string' ? s.color : PALETTE[(s.color != null ? s.color : i) % PALETTE.length]);

function niceMax(v) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * p;
}

Component({
  properties: {
    x: { type: Array, value: [] },
    series: { type: Array, value: [] },
    height: { type: Number, value: 400 },
    legend: { type: Boolean, value: true },
    emptyText: { type: String, value: '暂无数据' },
  },
  data: { src: '', cw: 0, legendItems: [], isEmpty: true },
  observers: {
    'x, series': function (x, series) {
      const isEmpty = !(x && x.length) || !(series || []).some((s) => (s.data || []).some((v) => v != null && v !== ''));
      this.setData({ isEmpty, legendItems: (series || []).map((s, i) => ({ name: s.name, rgb: rgbOf(s, i) })) });
      this.draw();
    },
  },
  lifetimes: {
    ready() { this.ready = true; this.draw(); },
  },
  methods: {
    draw() {
      if (!this.ready) return;
      // 屏外 canvas 宽度跟随容器，转出的图片不拉伸
      this.createSelectorQuery().select('.chart').boundingClientRect((box) => {
        const cw = box && box.width ? box.width : 0;
        if (cw && cw !== this.data.cw) this.setData({ cw }, () => this.paintNode());
        else this.paintNode();
      }).exec();
    },
    paintNode() {
      this.createSelectorQuery().select('#c').fields({ node: true, size: true }).exec((res) => {
        const r = res && res[0];
        if (!r || !r.node) return;
        const canvas = r.node;
        const dpr = (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()).pixelRatio || 2;
        canvas.width = r.width * dpr;
        canvas.height = r.height * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        this.paint(ctx, r.width, r.height);
        // 画完转图片显示：canvas 放在屏外，避免原生层在滚动 / 布局变化时错位
        wx.canvasToTempFilePath({
          canvas,
          success: (img) => this.setData({ src: img.tempFilePath }),
        }, this);
      });
    },
    paint(ctx, W, H) {
      const { x, series } = this.data;
      ctx.clearRect(0, 0, W, H);
      const L = 36; const R = 12; const T = 12; const B = 24;
      const all = series.flatMap((s) => s.data || []).map(Number).filter((n) => !Number.isNaN(n));
      const max = niceMax(Math.max(0, ...all) * 1.1);
      const pw = W - L - R; const ph = H - T - B;
      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#999';
      ctx.strokeStyle = '#eee';
      ctx.lineWidth = 1;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 4; i += 1) {
        const y = T + ph - (ph * i) / 4;
        ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(W - R, y); ctx.stroke();
        ctx.fillText(String(Math.round((max * i) / 4)), L - 6, y);
      }
      const n = Math.max(x.length, ...series.map((s) => (s.data || []).length), 1);
      const hasBar = series.some((s) => s.type === 'bar');
      const step = hasBar ? pw / n : (n > 1 ? pw / (n - 1) : 0);
      const px = (i) => (hasBar ? L + step * (i + 0.5) : L + step * i);
      const py = (v) => T + ph - (ph * (Number(v) || 0)) / max;
      ctx.textBaseline = 'top';
      const every = Math.ceil(n / 6);
      x.forEach((raw, i) => {
        if (i % every !== 0 && i !== n - 1) return;
        const label = /^\d{4}-\d{2}-\d{2}/.test(String(raw)) ? String(raw).slice(5, 10) : raw;
        ctx.textAlign = i === 0 && !hasBar ? 'left' : i === n - 1 && !hasBar ? 'right' : 'center';
        ctx.fillText(String(label), px(i), T + ph + 6);
      });
      series.forEach((s, si) => {
        const rgb = rgbOf(s, si);
        const data = (s.data || []).map(Number);
        if (s.type === 'bar') {
          const bw = Math.min(16, (step * 0.6) / series.length);
          ctx.fillStyle = `rgb(${rgb})`;
          data.forEach((v, i) => { const h = T + ph - py(v); ctx.fillRect(px(i) - (bw * series.length) / 2 + bw * si, py(v), bw - 1, h); });
          return;
        }
        if (!data.length) return;
        const pts = data.map((v, i) => [px(i), py(v)]);
        const path = () => {
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i += 1) {
            const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i]; const cx = (x0 + x1) / 2;
            ctx.bezierCurveTo(cx, y0, cx, y1, x1, y1);
          }
        };
        const g = ctx.createLinearGradient(0, T, 0, T + ph);
        g.addColorStop(0, `rgba(${rgb},0.15)`); g.addColorStop(1, `rgba(${rgb},0.05)`);
        ctx.beginPath(); path(); ctx.lineTo(pts[pts.length - 1][0], T + ph); ctx.lineTo(pts[0][0], T + ph); ctx.closePath();
        ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); path(); ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 2; ctx.stroke();
      });
    },
  },
});
