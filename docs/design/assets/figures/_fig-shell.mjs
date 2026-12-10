// 本站配图公共壳:同一套令牌 / 类名 / 明暗主题,每张图只写 SVG 正文。
// 配图规范:凡图一律 SVG(不用 ASCII 代码块),每份是可独立打开的完整页面(图 + 图注 + 出处)。
// 界面图规范:一律从原型 mock 的 HTML 原样移植(_port-dom.mjs,清单 _ui-ports.json),不用截图;
//   取完整的界面(整块 .app / .shell 或 mock 里的整节),高保真到与原型逐像素对得上,文字可选可搜,任何缩放都清晰。
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const textW = (s) => [...s].reduce((n, ch) => n + (/[⺀-鿿豈-﫿＀-￯]/.test(ch) ? 11.6 : 6.6), 0);

export function painter() {
  const out = [];
  const p = (s) => out.push(s);
  const rect = (x, y, w, h, cls = 'card', r = 7) => p(`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`);
  const text = (x, y, cls, s, anchor) => p(`<text class="${cls}" x="${x}" y="${y}"${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(s)}</text>`);
  const line = (d, cls = 'flow', marker = 'ah') => p(`<path class="${cls}" d="${d}"${marker ? ` marker-end="url(#${marker})"` : ''}/>`);
  const chipRow = (x, y, items, cls = 'chip', gap = 8, pad = 10, h = 24) => {
    let cx = x;
    for (const it of items) {
      const w = Math.round(pad * 2 + textW(it));
      rect(cx, y, w, h, cls, 6);
      text(cx + w / 2, y + 16.5, 'chiptext', it, 'middle');
      cx += w + gap;
    }
    return cx;
  };
  const card = (x, y, w, h, title, lines = [], cls = 'card', titleCls = 'dname') => {
    rect(x, y, w, h, cls);
    text(x + 12, y + 20, titleCls, title);
    lines.forEach((l, i) => text(x + 12, y + 38 + i * 15, 'micro', l));
  };
  return { out, p, rect, text, line, chipRow, card, svg: () => out.join('\n') };
}

export const BASE_STYLE = `
  :root{
    --bg:#FBFBF9;--bg-subtle:#F5F5F4;--surface:#FFFFFF;
    --fg:#141413;--fg-muted:#5C5B57;--fg-faint:#8C897F;
    --line:rgba(20,20,19,.09);--line-2:rgba(20,20,19,.15);
    --accent:#8a1c2b;--accent-deep:#6f1622;--accent-tint:#f8ecee;
    --ok:#14304d;--ok-tint:#e8eef5;--warn:#8a5a1c;--warn-bg:#f7f0e6;--warn-line:#e6d5b8;
    --serif:'Noto Serif SC','Songti SC',ui-serif,Georgia,serif;
    --sans:-apple-system,'PingFang SC','Segoe UI',ui-sans-serif,system-ui,sans-serif;
    --mono:'SF Mono','Cascadia Code',ui-monospace,Menlo,Consolas,monospace;
  }
  @media (prefers-color-scheme:dark){:root{
    --bg:#0E0D0B;--bg-subtle:#1A1714;--surface:#17140F;
    --fg:#EDECE5;--fg-muted:#A09E96;--fg-faint:#79746A;
    --line:rgba(237,236,229,.11);--line-2:rgba(237,236,229,.19);
    --accent:#c4667a;--accent-deep:#d6889a;--accent-tint:#2b1a1e;
    --ok:#8fb0cf;--ok-tint:#16202b;--warn:#d6a94e;--warn-bg:#241E12;--warn-line:#4A3D1E;
  }}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--fg);font-family:var(--sans);font-size:15px;line-height:1.65;padding:34px 26px 60px}
  .page{max-width:1200px;margin:0 auto}
  h1{font-family:var(--serif);font-size:24px;font-weight:600;margin:0 0 4px}
  .sub{color:var(--fg-muted);font-size:14px;margin:0 0 20px;font-family:var(--serif)}
  .fig-stage{border:1px solid var(--line-2);border-radius:0;background:var(--surface);padding:16px 14px 12px;overflow:visible}
  figcaption{margin-top:12px;font-size:12.5px;color:var(--fg-faint);font-family:var(--serif);font-style:italic}
  svg{display:block;width:100%;height:auto;max-width:100%}
  .legend{list-style:none;padding:0;margin:14px 0 0;display:flex;flex-wrap:wrap;gap:8px 18px;font-size:12.5px;color:var(--fg-muted)}
  .legend i{display:inline-block;width:12px;height:12px;vertical-align:-2px;margin-right:6px;border:1px solid var(--line-2);background:var(--surface)}
  .legend .l-acc{background:var(--accent-tint);border-color:var(--accent)}
  .legend .l-ok{background:var(--ok-tint);border-color:transparent}
  .legend .l-sub{background:var(--bg-subtle)}
  .note{font-size:12.5px;color:var(--fg-muted);margin:10px 0 0;overflow-wrap:anywhere}
`;
export const SVG_STYLE = `
  svg text{font-family:var(--sans);fill:var(--fg)}
  .card{fill:var(--surface);stroke:var(--line-2);stroke-width:1}
  .fb-card{fill:var(--bg-subtle);stroke:var(--line-2)}
  .band-label{fill:var(--bg-subtle);stroke:var(--line);stroke-width:1}
  .mid-card{fill:var(--accent-tint);stroke:var(--accent);stroke-width:1.4}
  .engine-card{fill:var(--accent-tint);stroke:var(--accent);stroke-width:1}
  .conseq-card{fill:var(--ok-tint);stroke:none}
  .chip{fill:var(--bg-subtle);stroke:var(--line);stroke-width:1}
  .chip-role{fill:var(--surface);stroke:var(--accent);stroke-width:1}
  .chip-accent{fill:var(--accent-tint);stroke:var(--accent);stroke-width:1}
  .bandno{font-family:var(--mono);font-size:11px;font-weight:700;fill:var(--accent-deep)}
  .layer{font-size:15px;font-weight:700}
  .layer-a{font-size:15px;font-weight:700;fill:var(--accent-deep)}
  .cname-a{font-size:12.5px;font-weight:700;fill:var(--accent-deep)}
  .dname{font-size:12px;font-weight:700}
  .hint{font-size:11.5px;fill:var(--fg-muted)}
  .micro{font-size:10.8px;fill:var(--fg-faint)}
  .okmicro{font-size:11px;font-weight:700;fill:var(--ok)}
  .chiptext{font-size:11.5px;fill:var(--fg-muted)}
  .code{font-family:var(--mono);font-size:10.8px;font-weight:700;fill:var(--accent-deep)}
  .flow{stroke:var(--fg-faint);stroke-width:1.8;fill:none}
  .tie{stroke:var(--accent);stroke-width:1.4;fill:none;stroke-dasharray:5 4}
  .flowlabel{font-size:11.5px;font-weight:700;fill:var(--fg-muted)}
  .tielabel{font-size:11px;font-weight:700;fill:var(--accent-deep)}
`;
export const STYLE = BASE_STYLE + SVG_STYLE;

export const DEFS = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
<path d="M0 0 L10 5 L0 10 z" fill="var(--fg-faint)"/></marker>
<marker id="ahr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
<path d="M0 0 L10 5 L0 10 z" fill="var(--accent)"/></marker></defs>`;

export function page({ title, sub, W, H, ariaLabel, svg, caption, legend = [], note, historicalNote }) {
  const legendHtml = legend.length
    ? `<ul class="legend">${legend.map(([cls, t]) => `<li><i class="${cls}"></i>${esc(t)}</li>`).join('')}</ul>\n` : '';
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>${STYLE}</style></head><body><div class="page">
<h1>${esc(title)}</h1>
<p class="sub">${esc(sub)}</p>
<figure class="fig-stage">
${historicalNote ? `<figcaption class="note">${esc(historicalNote)}</figcaption>\n` : ''}<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMin meet" role="img" aria-label="${esc(ariaLabel)}">
${DEFS}
${svg}
</svg>
<figcaption>${esc(caption)}</figcaption>
</figure>
${legendHtml}<p class="note">${esc(note)}</p>
</div></body></html>
`;
}
