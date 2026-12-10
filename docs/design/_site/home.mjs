// 首页：沿用 feibing-neo-design 首页的结构与样式（home.css 原样复用），只换本项目的内容。
import fs from 'node:fs';
export const homeStyles = fs.readFileSync(new URL('./home.css', import.meta.url), 'utf8');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 企微里的小程序：一部手机 + 五个 Tab，与 feibing-neo-design 首页插画同一色系
function phoneArt() {
  const tabs = ['首页', '互联', '客户', '数据', '管理'];
  const tabX = (i) => 306 + i * 42;
  const tiles = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) tiles.push(`<rect x="${300 + c * 46}" y="${300 + r * 52}" width="34" height="34" rx="8"/>`);
  return `<svg class="nd-world-art" viewBox="0 0 760 640" role="img" aria-labelledby="fc-art-title"><title id="fc-art-title">企业微信里的飞冰互联小程序：五个 Tab 与管理菜单组成的页面树</title>
 <defs><linearGradient id="fc-screen" x2=".8" y2="1"><stop stop-color="#edf0d3"/><stop offset="1" stop-color="#b0c3a3"/></linearGradient></defs>
 <g fill="none" stroke="#47745b"><circle cx="390" cy="330" r="250" stroke-dasharray="2 6"/><circle cx="390" cy="330" r="190" stroke-opacity=".6"/></g>
 <rect x="270" y="120" width="240" height="440" rx="34" fill="#173f33" stroke="#8eaf8d" stroke-width="1.5"/>
 <rect x="284" y="150" width="212" height="380" rx="18" fill="url(#fc-screen)"/>
 <rect x="284" y="150" width="212" height="96" rx="18" fill="#699a7f" fill-opacity=".55"/>
 <g fill="#265140" fill-opacity=".85"><rect x="300" y="172" width="90" height="10" rx="5"/><rect x="300" y="194" width="140" height="8" rx="4" fill-opacity=".45"/><rect x="300" y="212" width="110" height="8" rx="4" fill-opacity=".45"/></g>
 <g fill="#fdfcf5" stroke="#8eaf8d">${tiles.join('')}</g>
 <rect x="284" y="478" width="212" height="52" fill="#fdfcf5" fill-opacity=".9"/>
 <g font-family="PingFang SC, sans-serif" font-size="11" fill="#265140" text-anchor="middle">${tabs.map((t, i) => `<circle cx="${tabX(i)}" cy="494" r="5" fill="${i === 4 ? '#ff7622' : '#699a7f'}"/><text x="${tabX(i)}" y="518">${t}</text>`).join('')}</g>
 <g font-family="ui-monospace, Menlo, monospace" font-size="15" letter-spacing="3" fill="#cad9b9">
  <text x="560" y="190">TAROv3</text><text x="560" y="212" font-size="12" letter-spacing="0" fill="#a0b59b">旧代码 = 需求</text>
  <text x="560" y="420">NATIVE</text><text x="560" y="442" font-size="12" letter-spacing="0" fill="#a0b59b">微信原生小程序</text>
  <text x="70" y="300">PAGE TREE</text><text x="70" y="322" font-size="12" letter-spacing="0" fill="#a0b59b">5 个 Tab · 16 个管理入口</text>
 </g>
 <g fill="none" stroke="#a9c397" stroke-width="1.3"><path d="M552 205 C520 220 512 240 500 260"/><path d="M552 430 C530 440 515 450 500 455"/><path d="M220 310 C240 312 255 316 270 320"/></g>
</svg>`;
}

export function renderHome({ nav, visible }) {
  const bySlug = new Map(visible.map((e) => [e.slug, e]));
  const link = (slug, label, cls = '') => bySlug.has(slug) ? `<a class="${cls}" href="${esc(bySlug.get(slug).href)}">${esc(label)} <span aria-hidden="true">↗</span></a>` : '';
  const parentOf = new Map(nav.chapters.map((c) => [c.id, c.parent]));
  const within = (c, e) => { let id = e.chapter.id; while (id) { if (id === c.id) return true; id = parentOf.get(id); } return false; };
  const directory = nav.chapters.filter((c) => !c.parent && visible.some((e) => within(c, e))).map((c) => {
    const n = c.dir.slice(0, 2);
    const count = visible.filter((e) => within(c, e)).length;
    return `<a class="nd-directory-card" href="${esc(c.dir)}/index.html"><span class="nd-dir-num">${esc(n)}</span><div><h3>${esc(c.title)}</h3><p>${esc(c.blurb)}</p><small>${count} 篇设计文档</small></div><span class="nd-dir-arrow" aria-hidden="true">↗</span></a>`;
  }).join('');
  const paths = [
    ['01 / UNDERSTAND', '先看清，原来是什么。', '文档怎么读、整个应用怎样启动和分层、四百多个页面怎样挂到页面树上。', [['doc-spec', '文档总则'], ['app-architecture', '应用壳架构'], ['page-map', '页面地图与分包']]],
    ['02 / DECIDE', '再确认，要怎么改。', '旧代码就是需求，缺陷直接修；只有产品口径需要业主拍板，每项都附建议默认做法。', [['decisions', '待确认汇总'], ['page-map-all', '全量页面表']]],
    ['03 / BUILD', '然后，按原生重构。', '先建应用壳、请求层、组件与设计令牌，再沿页面树逐页落地原生分包。', [['comp-architecture', '组件与设计令牌'], ['app-architecture', '应用壳架构'], ['home-prototype', '首页 Tab 原型']]],
  ].filter((p) => p[3].some(([s]) => bySlug.has(s)));
  const pathHtml = paths.map((p) => `<article><span class="nd-eyebrow">${p[0]}</span><h3>${p[1]}</h3><p>${p[2]}</p><div>${p[3].map(([s, l]) => link(s, l)).join('')}</div></article>`).join('');
  return `<section class="nd-hero"><div class="nd-hero-inner"><div class="nd-hero-copy"><p class="nd-eyebrow">FEIBING CONNECT / NATIVE REBUILD</p><h1>旧代码就是需求，<br><em>原生重构做得更好。</em></h1><p class="nd-hero-lead">飞冰互联企业微信小程序新版本的逐页设计。<br class="nd-desktop-break">从 Taro 源码与实际运行梳理需求，按微信原生最优方案重构。</p><div class="nd-hero-actions"><a class="nd-primary" href="#product-system">浏览页面树 <span aria-hidden="true">↓</span></a>${link('doc-spec', '先读文档总则', 'nd-hero-secondary')}</div></div><figure class="nd-hero-figure">${phoneArt()}</figure></div><div class="nd-hero-foundations"><div><span>01 / SCOPE</span><p>新版可达 341 页</p></div><div><span>02 / PAGE TREE</span><p>五个 Tab · 管理下十六个入口</p></div><div><span>03 / BUILD</span><p>约 190 个原生页</p></div><a href="#reading-paths">开始阅读 <span aria-hidden="true">↓</span></a></div></section>
 <section class="nd-section nd-reading" id="reading-paths"><header class="nd-section-head"><span class="nd-eyebrow">01 / READING PATHS</span><div><h2>从三页开始，<br>进入整个应用。</h2><p>第一次了解，或要动手实现某个页面，都能找到起点。</p></div></header><div class="nd-paths">${pathHtml}</div></section>
 <section class="nd-section" id="product-system"><header class="nd-section-head"><span class="nd-eyebrow">02 / PAGE TREE</span><div><h2>按页面树分章，<br>每屏都是高保真。</h2><p>应用壳 → 五个 Tab → 管理下四组入口；每个节点三篇：总览 · 原型 · 架构。</p></div><span class="nd-index-count">${visible.length}<small>篇文档 · 当前可见范围</small></span></header><div class="nd-system-grid">${directory}</div></section>
 <section class="nd-evidence"><div><span class="nd-eyebrow">SOURCE-TRACED. VERIFIED IN RUNTIME.</span><h2>需求有出处，差距可追问。</h2><p>每屏都是从高保真原型移植的界面图，可切换到交互浏览；每篇列出所依据的原代码文件，与实际运行核对后的差距写在各原型「与实际运行的差距」一节。</p></div>${link('decisions', '查看待确认汇总', 'nd-text-link')}</section>`;
}
