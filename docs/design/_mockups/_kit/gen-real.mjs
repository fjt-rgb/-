#!/usr/bin/env node
/**
 * 由真实小程序样式生成原型用的「真组件层」：
 *   _kit/real.css               app.wxss + 全部自定义组件（components/** 与各分包 components/**）
 *   _kit/real-pages/<路由>.css   各页面自己的 wxss（按需 <link>）
 *
 * 换算：rpx → px 按基础库规则（375 宽：rpx ÷ 2 向下取整，1rpx = 0.5px）；env(safe-area-inset-*) → var(--safe-*)；Nvh → calc(N * var(--vh))；
 * position:fixed → absolute（钉在 .phone .body 里，移植器不支持 fixed）；var(--color-*) 令牌原样保留（:root 与 .rpage 上定义）。
 *
 * 作用域（复刻小程序的组件样式隔离）：每个组件 / 页面的规则包在 CSS @scope 里——
 *   组件  @scope (.r-<组件名>) to (嵌套组件宿主的子元素, .slot)
 *   页面  @scope (.pg-<路由>, .pg-<路由> .slot) to (非 addGlobalClass 组件宿主的子元素)
 *   app   @scope (.rpage, .rpage .slot) to (同上)
 * 选择器里的 view/text/image → div/span/img，page → 页面根，:host → 组件宿主，自定义组件标签 → .r-<名>，
 * 其它内置组件标签（scroll-view、picker…）→ [wx="scroll-view"]。
 *
 * 用法：node docs/design/_mockups/_kit/gen-real.mjs   （改了 miniprogram/**.wxss 后重跑）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(KIT, '..', '..', '..', '..');
const MP = path.join(REPO, 'miniprogram');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
// --width=393 --out=<目录>：按别的机型宽度生成（compare.py 对照 393 宽模拟器截图时用），默认 375 写回 _kit/
const DEVICE_W = Number(arg('width', '375'));
const OUT_DIR = path.resolve(arg('out', KIT));
const OUT = path.join(OUT_DIR, 'real.css');
const OUT_PAGES = path.join(OUT_DIR, 'real-pages');

const SAFE = { top: '50px', bottom: '34px', left: '0px', right: '0px' };
const BUILTIN = new Set(['scroll-view', 'swiper', 'swiper-item', 'picker', 'picker-view', 'picker-view-column', 'navigator', 'rich-text', 'movable-area', 'movable-view',
  'cover-view', 'cover-image', 'form', 'radio', 'checkbox', 'radio-group', 'checkbox-group', 'switch', 'slider', 'map', 'web-view', 'editor', 'block', 'icon', 'progress',
  'open-data', 'ww-open-data', 'official-account', 'ad', 'camera', 'live-player', 'live-pusher', 'audio', 'match-media', 'page-container', 'root-portal', 'share-element']);
const KEEP_TAG = new Set(['button', 'input', 'textarea', 'canvas', 'video', 'label', 'slot']);
const TAG = { view: 'div', text: 'span', image: 'img' };

// ---------- 收集文件 ----------
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) return /^(node_modules|miniprogram_npm|\.)/.test(e.name) ? [] : walk(p);
  return e.name.endsWith('.wxss') ? [p] : [];
});
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const rel = (f) => path.relative(MP, f).replace(/\\/g, '/');

const files = walk(MP).filter((f) => rel(f) !== 'app.wxss');
const units = []; // {file, base, kind:'comp'|'page', json, js}
for (const f of files) {
  const base = f.slice(0, -5);
  const json = readJson(`${base}.json`);
  if (!json) continue; // 只被 @import 的片段（common.wxss 等）
  let js = ''; try { js = fs.readFileSync(`${base}.js`, 'utf8'); } catch {}
  units.push({ file: f, base: rel(base), kind: json.component ? 'comp' : 'page', json, js });
}

// 组件命名：r-<目录名>；重名的带上分包名
const comps = units.filter((u) => u.kind === 'comp');
const short = (u) => { const segs = u.base.split('/'); return segs[segs.length - 1] === 'index' ? segs[segs.length - 2] : segs[segs.length - 1]; };
const count = {}; comps.forEach((u) => { count[short(u)] = (count[short(u)] || 0) + 1; });
comps.forEach((u) => {
  const s = short(u);
  if (count[s] === 1) u.ns = `r-${s}`;
  else { const segs = u.base.split('/').filter((x) => !['subpages', 'pages', 'subpackage', 'components', 'index'].includes(x)); u.ns = `r-${segs.join('-')}`; }
  u.global = /addGlobalClass\s*:\s*true|styleIsolation\s*:\s*['"](apply-shared|shared)/.test(u.js);
});
units.filter((u) => u.kind === 'page').forEach((u) => { u.ns = `pg-${u.base.replace(/\//g, '-')}`; });
const byBase = new Map(comps.map((u) => [u.base, u]));

const HOSTS_ALL = comps.map((u) => `.${u.ns}`).join(',');
const HOSTS_ISO = comps.filter((u) => !u.global).map((u) => `.${u.ns}`).join(',');

// usingComponents 别名 → 命名空间
const resolveComp = (fromBase, p) => {
  const target = p.startsWith('/') ? p.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(fromBase), p));
  return byBase.get(target) || byBase.get(`${target}/index`);
};
const aliasMap = (u) => {
  const m = {};
  for (const [k, v] of Object.entries(u.json.usingComponents || {})) { const c = resolveComp(u.base, v); if (c) m[k] = c.ns; }
  return m;
};

// ---------- CSS 解析（wxss 不嵌套，够用） ----------
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
function parse(s) {
  const out = []; let i = 0;
  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (i >= s.length) break;
    if (s[i] === '}') { i++; continue; }
    let j = i; while (j < s.length && s[j] !== '{' && s[j] !== ';' && s[j] !== '}') j++;
    const prelude = s.slice(i, j).trim();
    if (s[j] === ';' || j >= s.length) { out.push({ stmt: prelude }); i = j + 1; continue; }
    if (s[j] === '}') { i = j + 1; continue; }
    // 找配对的 }
    let d = 1, k = j + 1; while (k < s.length && d) { if (s[k] === '{') d++; else if (s[k] === '}') d--; k++; }
    const body = s.slice(j + 1, k - 1);
    if (/^@(media|supports)/.test(prelude)) out.push({ at: prelude, children: parse(body) });
    else if (/^@/.test(prelude)) out.push({ raw: prelude, body });
    else out.push({ sel: prelude, body });
    i = k;
  }
  return out;
}
const inline = (file, seen = new Set()) => {
  if (seen.has(file)) return ''; seen.add(file);
  const src = stripComments(fs.readFileSync(file, 'utf8'));
  return src.replace(/@import\s+["']([^"']+)["']\s*;?/g, (m, p) => {
    const f = p.startsWith('/') ? path.join(MP, p) : path.resolve(path.dirname(file), p);
    return fs.existsSync(f) ? inline(f, seen) : `/* 未找到 ${p} */`;
  });
};

const num = (n) => String(Math.round(n * 1000) / 1000);
// 与基础库 wxss transformRPX 相同：rpx × 设备宽 / 750 后向下取整（+1e-4），非零却取整为 0 时 iOS 记 0.5px（375 宽：25rpx = 12px，1rpx = 0.5px）
const rpx = (n) => { if (!n) return 0; const v = Math.floor(Math.abs(n) * DEVICE_W / 750 + 0.0001); return (v === 0 ? 0.5 : v) * Math.sign(n); };
const value = (v) => v
  .replace(/(-?\d*\.?\d+)rpx/g, (m, n) => `${num(rpx(Number(n)))}px`)
  .replace(/(?:env|constant)\(\s*safe-area-inset-(top|bottom|left|right)\s*\)/g, (m, k) => `var(--safe-${k}, ${SAFE[k]})`)
  .replace(/(-?\d*\.?\d+)vh\b/g, (m, n) => `calc(${n} * var(--vh, 8.12px))`)
  .replace(/(-?\d*\.?\d+)vw\b/g, (m, n) => `${num(Number(n) * 3.75)}px`);
const decls = (body) => value(body).replace(/position\s*:\s*fixed/g, 'position: absolute').trim().replace(/\s*\n\s*/g, ' ');

const warn = new Set();
const selector = (sel, alias, kind) => sel.split(',').map((one) => one.trim()).filter(Boolean).map((one) => {
  let s = one.replace(/:host(\(([^)]*)\))?/g, (m, g, inner) => `:scope${inner || ''}`);
  // 类型选择器：出现在开头、组合符或 ( 之后
  s = s.replace(/(^|[\s>+~(,])([a-zA-Z][\w-]*)/g, (m, pre, tag) => {
    const t = tag.toLowerCase();
    if (t === 'page') return `${pre}:scope:not(.slot)`;
    if (TAG[t]) return pre + TAG[t];
    if (KEEP_TAG.has(t)) return pre + t;
    if (alias[tag]) return `${pre}.${alias[tag]}`;
    if (BUILTIN.has(t)) return `${pre}[wx="${t}"]`;
    if (/^(from|to)$/.test(t)) return m;
    if (t.includes('-')) { warn.add(`${kind}: 未知组件标签 ${tag}`); return `${pre}.r-${t}`; }
    warn.add(`${kind}: 类型选择器 ${tag}`); return m;
  });
  return s;
}).join(', ');

const keyframes = new Map();
function emit(nodes, alias, kind) {
  const out = [];
  for (const n of nodes) {
    if (n.stmt) continue;
    if (n.raw) { if (/^@keyframes/.test(n.raw)) keyframes.set(n.raw, `${n.raw} { ${value(n.body).replace(/\s+/g, ' ').trim()} }`); else if (!/^@font-face/.test(n.raw)) warn.add(`${kind}: 跳过 ${n.raw}`); continue; }
    if (n.at) { out.push({ at: n.at, rules: emit(n.children, alias, kind) }); continue; }
    const d = decls(n.body); if (!d) continue;
    out.push(`  ${selector(n.sel, alias, kind)} { ${d} }`);
  }
  return out;
}
const scoped = (start, end, rules, label) => {
  const flat = rules.filter((r) => typeof r === 'string');
  const media = rules.filter((r) => typeof r !== 'string');
  let s = `/* ${label} */\n@scope (${start}) to (${end}) {\n${flat.join('\n')}\n}\n`;
  for (const m of media) s += `${m.at} {\n@scope (${start}) to (${end}) {\n${m.rules.filter((r) => typeof r === 'string').join('\n')}\n}\n}\n`;
  return s;
};

// ---------- app.wxss ----------
const appNodes = parse(inline(path.join(MP, 'app.wxss')));
const pageRule = appNodes.find((n) => n.sel === 'page');
const tokens = pageRule ? decls(pageRule.body).split(';').map((x) => x.trim()).filter((x) => x.startsWith('--')).join('; ') : '';
const ISO_END = `:scope :is(${HOSTS_ISO}) > *`;
const ALL_END = `:scope :is(${HOSTS_ALL}) > *, :scope .slot`;

const head = `/* 真组件层 · 由 _kit/gen-real.mjs 从 miniprogram/**.wxss 生成，勿手改（改源 wxss 后重跑：node docs/design/_mockups/_kit/gen-real.mjs）。
 *
 * 怎么镜像一个真实组件 / 页面（照 wxml 抄结构，类名一个不改）：
 *   1. 手机 .body 加页面根类：<div class="body rpage pg-subpages-shop-shop-list-index">（pg- + 路由，/ 换成 -；页面私有样式另 <link> _kit/real-pages/<路由>.css）。
 *      rpage = 小程序的 page 元素（app.wxss + 令牌 + 14px/1.5 字体）。
 *   2. 标签替换：<view> → <div>，<text> → <span>，<image> → <img>（mode 属性照抄：mode="aspectFit" 等有对应样式），
 *      <block> 直接去掉；其它内置组件保留成 <div wx="scroll-view|picker|navigator…">，button / input / textarea 照用原标签。
 *      <input placeholder-class="ph"> 的占位文字写成 <div class="input"><span class="ph">请输入名称</span></div>（与小程序渲染一致）。
 *   3. 自定义组件：标签换成 <div class="r-<组件名>">（宿主，默认 inline，与小程序一致），里面抄该组件 index.wxml 的结构；
 *      页面传进 <slot> 的内容包一层 <div class="slot">（display: contents）——slot 内按页面样式算，组件样式不进来。
 *      组件名 = components/<名>/index 的 <名>；分包组件同理（重名时见下方各段注释里的命名空间）。
 *   4. wx:if / wx:for 展开成静态结构；{{}} 填示意数据（位数、行数与真实一致）；style="{{…}}" 里的 rpx 自己 ÷ 2 写成 px。
 *   5. 图标 / 图片用源码里同一个地址：CDN 直接写 URL；本地资源写 ../../../../miniprogram/assets/…（移植时内联成 data URI）。
 * 单位：rpx → px 按基础库 transformRPX（375 宽：rpx ÷ 2 向下取整，1rpx = 0.5px）；env(safe-area-inset-bottom) = var(--safe-bottom, 34px)；Nvh = N × var(--vh)（mp.js 按导航类型设置）。
 */
:root { ${tokens}; --safe-top: ${SAFE.top}; --safe-bottom: ${SAFE.bottom}; --vh: 8.12px; }

/* 小程序内置组件默认样式（零优先级） */
:where(.rpage) { display: block; ${decls(pageRule ? pageRule.body : '')} }
:where(.rpage) :where(div) { display: block; }
:where(.rpage) :where(img) { display: inline-block; width: 320px; height: 240px; overflow: hidden; }
:where(.rpage) :where(img[mode=widthFix]) { height: auto; }
:where(.rpage) :where(img[mode=heightFix]) { width: auto; }
:where(.rpage) :where(img[mode=aspectFit]) { object-fit: contain; }
:where(.rpage) :where(img[mode=aspectFill]) { object-fit: cover; }
:where(.rpage) :where(input) { display: block; height: 1.4rem; min-height: 1.4rem; border: 0; padding: 0; margin: 0; background: transparent; font: inherit; color: inherit; outline: 0; text-overflow: clip; overflow: hidden; }
:where(.rpage) :where(div.input, div[wx=input]) { height: 1.4rem; line-height: 1.4rem; overflow: hidden; white-space: nowrap; }
:where(.rpage) :where(textarea) { display: block; width: 300px; height: 150px; border: 0; padding: 0; margin: 0; background: transparent; font: inherit; color: inherit; outline: 0; resize: none; }
:where(.rpage) :where(button) { position: relative; display: block; margin: 0 auto; padding: 0 14px; box-sizing: border-box; font-family: inherit; font-size: 18px; font-weight: normal; text-align: center; text-decoration: none; line-height: 2.55555556; border-radius: 5px; border: 0; color: #000; background-color: #f8f8f8; overflow: hidden; }
:where(.rpage) :where(button)::after { content: " "; width: 200%; height: 200%; position: absolute; top: 0; left: 0; border: 1px solid rgba(0,0,0,.2); transform: scale(.5); transform-origin: 0 0; box-sizing: border-box; border-radius: 10px; }
:where(.rpage) :where([wx=scroll-view], [wx=swiper], [wx=swiper-item], [wx=picker], [wx=navigator], [wx=rich-text], [wx=form], [wx=cover-view]) { display: block; }
:where(.rpage) :where([wx=scroll-view]) { overflow: hidden; }
:where(.rpage) :where(.slot, [wx=block]) { display: contents; }
:where(${HOSTS_ALL}) { display: inline; }
`;

// app.wxss 里纯标签选择器的规则（view, text, image… { box-sizing: border-box }）：真机上对所有自定义组件内部同样生效
// （截图实测 form-item 行高 50 而不是 70），所以不设组件边界，整页生效；类选择器规则仍只到 addGlobalClass 组件为止。
const isTagOnly = (n) => n.sel && n.sel !== 'page' && n.sel.split(',').every((s) => /^\s*[a-zA-Z][\w-]*\s*$/.test(s) && s.trim() !== 'page');
let css = head;
const appTag = emit(appNodes.filter(isTagOnly), {}, 'app.wxss');
if (appTag.length) css += `/* app.wxss 标签选择器（整页生效，含全部自定义组件内部） */\n@scope (.rpage) {\n${appTag.join('\n')}\n}\n`;
css += scoped('.rpage, .rpage .slot', ISO_END, emit(appNodes.filter((n) => n.sel !== 'page' && !isTagOnly(n)), {}, 'app.wxss'), 'app.wxss（页面与 addGlobalClass 组件可见）');
for (const u of comps.sort((a, b) => a.base.localeCompare(b.base))) {
  const nodes = parse(inline(u.file));
  css += scoped(`.${u.ns}`, ALL_END, emit(nodes, aliasMap(u), u.base), `${u.base} → .${u.ns}${u.global ? '（addGlobalClass：页面 / app 样式可进入）' : ''}`);
  // addGlobalClass 组件：app 规则已由上面的 app scope 覆盖（宿主不在 ISO 限界里）
}
css += `\n/* keyframes */\n${[...keyframes.values()].join('\n')}\n`;
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, css);

// ---------- 页面 ----------
fs.rmSync(OUT_PAGES, { recursive: true, force: true });
fs.mkdirSync(OUT_PAGES, { recursive: true });
const pages = units.filter((u) => u.kind === 'page');
for (const u of pages) {
  keyframes.clear();
  const nodes = parse(inline(u.file));
  let s = `/* ${u.base}.wxss → .${u.ns}（gen-real.mjs 生成，勿手改）。用法：<link rel="stylesheet" href="../_kit/real-pages/${u.ns.slice(3)}.css">，手机 .body 加 class="rpage ${u.ns}" */\n`;
  s += scoped(`.${u.ns}, .${u.ns} .slot`, ISO_END, emit(nodes, aliasMap(u), u.base), u.base);
  if (keyframes.size) s += `${[...keyframes.values()].join('\n')}\n`;
  fs.writeFileSync(path.join(OUT_PAGES, `${u.ns.slice(3)}.css`), s);
}

console.log(`[${DEVICE_W} 宽] real.css ${Math.round(css.length / 1024)} KB · ${comps.length} 个组件 · ${pages.length} 个页面 → _kit/real-pages/`);
console.log('组件命名空间：', comps.map((u) => u.ns).join(' '));
if (warn.size) console.log(`提示（${warn.size}）：\n  ${[...warn].slice(0, 40).join('\n  ')}`);
