#!/usr/bin/env node
/**
 * 把 mock 原型里的界面「原样搬」成本站配图:不截图,搬 mock 自己的 HTML 结构与样式。
 *
 * 做法:Playwright 打开 mock(可先跳 hash / 点按钮切到某一屏),取选中的元素,
 * 逐元素把浏览器算出来的样式(computed style)与同标签默认样式比较,只留不同的那部分,
 * 相同的样式串合并成一个类;::before / ::after 有内容的另写规则;图片与背景图转 data URI。
 * 产物是纯 HTML + CSS,文字可选可搜,任何缩放都清晰;按正文栏宽度整体等比缩放(zoom)。
 * 站点样式不会渗进来:根上 all:revert 把作者样式全部退回浏览器默认,再由这些类补回 mock 的样式。
 *
 * 用法:
 *   node _port-dom.mjs --batch _ui-ports.json [{src, slug, title, sub?, caption?, hash?, clicks?, css?, unfix?, selector, width?, waitMs?}, …]
 *   node _port-dom.mjs --src <mock.html> --slug S --title T --selector "<css>" [--hash #x] [--click "<css>"]… [--width 1440]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE_STYLE, esc } from './_fig-shell.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..', '..');
// 本仓库不装前端依赖：Playwright 取自 feibing-neo-rust/frontend（可用 PLAYWRIGHT_FROM 覆盖）
const require = createRequire(process.env.PLAYWRIGHT_FROM || '/Users/neo/git/feibing-neo-rust_20260708/frontend/package.json');
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const opts = (k) => argv.flatMap((a, i) => (a === `--${k}` ? [argv[i + 1]] : []));

// 在页面里执行:返回 { html, css, width, height, fonts }
// 星号写成 &#42;:mock 里的脱敏账号(如 955***873)含字面 **,站点渲染闸会把它当成没配对的粗体。
export const portInPage = async ([selector, slug]) => {
  const root = document.querySelector(selector);
  if (!root) throw new Error(`选择器没有命中:${selector}`);
  const RENAME = { FIGURE: 'div', FIGCAPTION: 'div', BODY: 'div', HTML: 'div', MAIN: 'div' };
  const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TEMPLATE', 'NOSCRIPT', 'IFRAME']);
  // 尺寸由布局推出来,固定下来反而会在字体略有差异时溢出;-webkit- 私有属性与 svg 几何属性(已在属性里)不搬。
  const DROP = new Set(['block-size', 'inline-size', 'min-block-size', 'min-inline-size', 'max-block-size', 'max-inline-size',
    'transform-origin', 'perspective-origin', 'd', 'x', 'y', 'r', 'cx', 'cy', 'rx', 'ry', 'cursor', 'pointer-events',
    'caret-color', 'transition', 'transition-property', 'transition-duration', 'transition-delay', 'transition-timing-function',
    'animation-name', 'animation-duration', 'will-change', 'user-select', 'view-transition-name']);
  // 自定义属性(--x)已经解析进各属性的值里;逻辑属性(-block-/-inline-)与物理属性重复
  const LOGICAL = /^(border|margin|padding|inset|scroll-margin|scroll-padding|overflow|contain-intrinsic)-(block|inline)|^(min|max)-(block|inline)-size$|^border-(start|end)-(start|end)-radius$/;
  const CURRENT = new Set(['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'outline-color', 'text-decoration-color', 'column-rule-color', 'text-emphasis-color', '-webkit-text-fill-color', '-webkit-text-stroke-color', 'caret-color']);
  const keepProp = (p) => !p.startsWith('--') && !LOGICAL.test(p) && !DROP.has(p) && (!p.startsWith('-webkit-') || p === '-webkit-line-clamp' || p === '-webkit-box-orient' || p === '-webkit-text-fill-color' || p === '-webkit-background-clip');

  // 同标签默认样式:在一个空白 iframe 里量(与 mock 同为标准模式)
  const ifr = document.createElement('iframe');
  ifr.style.cssText = 'position:absolute;left:-99999px;width:1200px;height:200px;border:0';
  document.body.appendChild(ifr);
  const bdoc = ifr.contentDocument; bdoc.open(); bdoc.write('<!doctype html><html><body></body></html>'); bdoc.close();
  const defCache = new Map();
  const defaults = (tag, ns, pseudo) => {
    const key = `${ns}|${tag}|${pseudo || ''}`;
    if (defCache.has(key)) return defCache.get(key);
    let el;
    if (ns === 'svg') { const svg = bdoc.createElementNS('http://www.w3.org/2000/svg', 'svg'); bdoc.body.appendChild(svg); el = tag === 'svg' ? svg : svg.appendChild(bdoc.createElementNS('http://www.w3.org/2000/svg', tag)); }
    else { el = bdoc.createElement(tag); if (tag === 'a') el.setAttribute('href', '#'); bdoc.body.appendChild(el); }
    const cs = ifr.contentWindow.getComputedStyle(el, pseudo || null);
    const m = {}; for (const p of cs) m[p] = cs.getPropertyValue(p);
    defCache.set(key, m); return m;
  };
  const inheritedProbe = (() => { // 哪些属性会继承:看空白页里 body 改了值,子元素是否跟着变
    const set = new Set(['color', 'font-family', 'font-size', 'font-style', 'font-weight', 'font-variant', 'font-stretch', 'font-feature-settings', 'font-kerning', 'font-optical-sizing', 'font-variation-settings',
      'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-indent', 'text-transform', 'white-space', 'white-space-collapse', 'text-wrap', 'text-wrap-mode', 'text-wrap-style', 'word-break', 'overflow-wrap', 'line-break',
      'visibility', 'list-style-type', 'list-style-position', 'list-style-image', 'border-collapse', 'border-spacing', 'caption-side', 'empty-cells', 'direction', 'writing-mode', 'tab-size', 'hyphens', 'quotes',
      'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-miterlimit', 'text-anchor', 'dominant-baseline', 'paint-order',
      '-webkit-text-fill-color', 'text-rendering', 'text-shadow', 'font-synthesis', 'font-synthesis-weight', 'font-synthesis-style', 'text-underline-position', 'text-decoration-skip-ink', 'text-emphasis-color', 'hanging-punctuation', 'orphans', 'widows', 'color-scheme', 'accent-color', 'font-palette', 'font-size-adjust', 'text-size-adjust', 'math-depth', 'math-style', 'ruby-position']);
    return set;
  })();

  const toDataUrl = async (url) => {
    try { const r = await fetch(url); const b = await r.blob(); return await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }); }
    catch { return url; }
  };
  // 同文档片段引用(svg 的 fill:url(#grad) 等,computed style 会写成 <本页 URL>#grad):还原成 #grad,不当外部资源抓
  const selfBase = location.href.split('#')[0];
  const fixUrls = async (val) => {
    const urls = [...val.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]).filter((u) => !u.startsWith('data:'));
    for (const u of urls) {
      const hash = u.indexOf('#');
      // svg 元素的 id 移植时加了 `${slug}--` 前缀(见 walk),样式里的 url(#frag) 也跟着加,否则渐变、滤镜指空(顾问徽章发黑)
      const pre = (f) => (f.startsWith(`#${slug}--`) ? f : `#${slug}--${f.slice(1)}`);
      if (hash === 0) { val = val.replace(`url("${u}")`, `url("${pre(u)}")`); continue; }
      if (hash > 0 && u.slice(0, hash) === selfBase) { val = val.replace(u, pre(u.slice(hash))); continue; }
      val = val.replace(u, await toDataUrl(u));
    }
    return val;
  };

  const classOf = new Map(); const rules = []; const pseudoRules = [];
  const classFor = (decl) => { if (!decl) return ''; if (!classOf.has(decl)) { const c = `s${classOf.size}`; classOf.set(decl, c); rules.push(`.${c}{${decl}}`); } return classOf.get(decl); };
  let pseudoN = 0;
  const fonts = new Set();

  // 高度:只在它真约束了布局时才搬(去掉后元素高度会变);图标、图片等替换元素一律搬
  const REPLACED = new Set(['svg', 'IMG', 'CANVAS', 'INPUT', 'TEXTAREA', 'VIDEO', 'IFRAME']);
  // 声明值:从 mock 自己的样式表里按层叠找出这个属性被写成了什么(没写 = auto)。
  // 尺寸、定位、外边距只认声明值 —— computed style 给的是算好的像素,冻住后在缩放或收缩包裹的布局里会走样。
  const specificity = (sel) => {
    let s = sel.replace(/:(?:where)\([^)]*\)/g, '').replace(/::?(?:before|after|first-line|first-letter|marker|placeholder|selection)\b/g, ' E');
    const ids = (s.match(/#[\w-]+/g) || []).length;
    const cls = (s.match(/\.[\w-]+|\[[^\]]*\]|:(?!not|is|where)[\w-]+(\([^)]*\))?/g) || []).length;
    const tags = (s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]*\]|:[\w-]+(\([^)]*\))?/g, ' ').match(/(^|[\s>+~(])[a-zA-Z][\w-]*/g) || []).length;
    return ids * 1e6 + cls * 1e3 + tags;
  };
  const splitSel = (t) => { const out = []; let d = 0, cur = ''; for (const ch of t) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((x) => x.trim()).filter(Boolean); };
  const RULES = []; let sheetsOk = true;
  // @scope（_mockups/_kit/real.css 的组件样式隔离）：记下 start / end，匹配时按作用域判断，不然 .bar 会匹配到别的组件里的 .bar
  const collect = (list, container = false, scope = null) => { for (const r of list) {
    if (r.type === 1) RULES.push({ sels: splitSel(r.selectorText).map((x) => ({ x, sp: specificity(x) })), style: r.style, order: RULES.length, container, scope });
    else if (r.constructor?.name === 'CSSScopeRule') collect(r.cssRules, container, { start: r.start, end: r.end });
    else if (r.media && r.cssRules) { if (matchMedia(r.media.mediaText).matches) collect(r.cssRules, container, scope); }
    // @import 进来的表(mock 常直接 @import 生产组件 CSS)没有 cssRules,规则在 r.styleSheet 里;漏掉它,声明的高度/外边距会被当成「作者没写」丢掉
    else if (r.type === 3 && r.styleSheet) { if (!r.media?.mediaText || matchMedia(r.media.mediaText).matches) { try { collect(r.styleSheet.cssRules, container); } catch { sheetsOk = false; } } }
    else if (r.cssRules) collect(r.cssRules, container || r.constructor?.name === 'CSSContainerRule', scope);
  } };
  for (const sh of document.styleSheets) { try { collect(sh.cssRules); } catch { sheetsOk = false; } }
  // 简写里带 var()(如 margin: calc(-1*var(--x)) 0 var(--y) var(--z))时,浏览器在替换前不给出各边的长手值;
  // 认作「作者写了、值靠变量」,调用方会改用 mock 里算好的像素
  const viaVarShorthand = (style, prop) => {
    const m = /^(margin|padding|inset)-(top|right|bottom|left)$/.exec(prop) || (/^(top|right|bottom|left)$/.test(prop) ? [null, 'inset'] : null);
    const v = m ? style.getPropertyValue(m[1]) : '';
    return v && v.includes('var(') ? v : '';
  };
  // @scope 匹配：从自身往上找命中 start 的根 R；选择器无 :scope 时相当于「R 的后代」；R 与 el 之间（含 el）不能命中 end
  const scopedMatch = (el, sel, sc) => {
    for (let R = el; R; R = R.parentElement) {
      if (!R.matches(sc.start)) continue;
      R.setAttribute('data-mp-scope', '');
      try {
        const s = sel.includes(':scope') ? sel.replace(/:scope/g, '[data-mp-scope]') : `[data-mp-scope] ${sel}`;
        if (!el.matches(s)) continue;
        if (sc.end) { const end = sc.end.replace(/:scope/g, '[data-mp-scope]'); let cut = false; for (let e = el; e && e !== R; e = e.parentElement) if (e.matches(end)) { cut = true; break; } if (cut) continue; }
        return true;
      } finally { R.removeAttribute('data-mp-scope'); }
    }
    return false;
  };
  const matchCache = new WeakMap();
  const declared = (el, prop) => {
    if (!sheetsOk || !el.matches) return undefined; // 读不到样式表时退回布局测试
    let m = matchCache.get(el);
    if (!m) { m = []; for (const r of RULES) { let best = -1; for (const s of r.sels) { try { if ((r.scope ? scopedMatch(el, s.x, r.scope) : el.matches(s.x)) && s.sp > best) best = s.sp; } catch {} } if (best >= 0) m.push({ r, sp: best }); } matchCache.set(el, m); }
    let win = null, key = -1;
    for (const { r, sp } of m) { const v = r.style.getPropertyValue(prop) || viaVarShorthand(r.style, prop); if (!v) continue; const k = (r.style.getPropertyPriority(prop) ? 2e12 : 0) + sp * 1e3 + r.order / 1e6; if (k > key) { key = k; win = v; } }
    const iv = el.style && el.style.getPropertyValue(prop);
    if (iv && (el.style.getPropertyPriority(prop) || key < 2e12)) win = iv;
    return win;
  };
  // A selector match does not establish that its @container condition is active.
  // For those geometry properties use the existing layout probe, preserving
  // active constraints without exporting an inactive width:100% as a fact.
  const containerGeometry = (el, prop) => {
    declared(el, prop); // Populate the same selector cache.
    return matchCache.get(el)?.some(({ r }) => r.container && (r.style.getPropertyValue(prop) || viaVarShorthand(r.style, prop)));
  };
  // 宽高同理:按 mock 的布局自己算得出来就不冻住(冻住的像素宽在缩放后会让文字折行)
  const sizeMatters = (el, prop) => {
    if (!el.style || (REPLACED.has(el.tagName) && (prop === 'width' || prop === 'height'))) return true;
    const a = el.getBoundingClientRect(), prev = el.style.getPropertyValue(prop), prio = el.style.getPropertyPriority(prop);
    el.style.setProperty(prop, 'auto', 'important');
    const b = el.getBoundingClientRect();
    if (prev) el.style.setProperty(prop, prev, prio); else el.style.removeProperty(prop);
    return ['x', 'y', 'width', 'height'].some((k) => Math.abs(a[k] - b[k]) > 0.5);
  };
  // margin:auto 在 computed style 里是算好的像素;换成 auto 后位置不变,就说明它本来是 auto
  const isAuto = (el, prop) => {
    if (!el.style) return false;
    // 外边距改了动的常常不是自己,而是后面的兄弟或父容器 —— 三者都量
    const watch = [el, el.nextElementSibling, el.parentElement].filter(Boolean);
    const a = watch.map((w) => w.getBoundingClientRect()), prev = el.style.getPropertyValue(prop), prio = el.style.getPropertyPriority(prop);
    el.style.setProperty(prop, 'auto', 'important');
    const b = watch.map((w) => w.getBoundingClientRect());
    if (prev) el.style.setProperty(prop, prev, prio); else el.style.removeProperty(prop);
    return a.every((r, i) => ['x', 'y', 'width', 'height'].every((k) => Math.abs(r[k] - b[i][k]) <= 0.5));
  };
  // 浏览器默认样式表给某些标签直接设了可继承属性(button 的字体、small 的字号、a 的颜色……):这些不能靠继承,要显式写
  const isSvgEl = (el) => el.namespaceURI === 'http://www.w3.org/2000/svg';
  // min-width / min-height:空白页里的 div 报 0px,看着与默认相同;但 flex / grid 子项的初值是 auto,
  // 作者写的 0 正是让它能收缩到容器里的那一笔(漏掉它,滚动列会撑到内容全高)。父级 display:contents 时往上找真正的容器。
  const inFlexOrGrid = (el) => { let p = el.parentElement; while (p && getComputedStyle(p).display === 'contents') p = p.parentElement; return !!p && /flex|grid/.test(getComputedStyle(p).display); };
  // 表单控件的字色由浏览器默认样式另设(buttontext / fieldtext),在 computed 里常与 div 默认同为黑色而被误当成继承;
  // 图里的复位会把它退回黑字,所以控件的 color 一律保留。
  const uaSets = (def, p, el) => def[p] !== defaults('div', 'html')[p] || (p === 'color' && !!el && /^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName));
  const styleDecl = async (cs, def, parentCs, isRoot, el) => {
    const out = []; const geo = []; const geoOut = geo;
    const lazy = el && !isSvgEl(el) && sheetsOk;
    const keepH = el && !lazy ? sizeMatters(el, 'height') : !el; // 伪元素（el 为空）保留高度，否则装饰条、空状态插画会塌成 0 高
    const keepW = el && !lazy ? (isRoot || sizeMatters(el, 'width')) : true;
    for (const p of cs) {
      if (!keepProp(p)) continue;
      let v = cs.getPropertyValue(p);
      const GEO = p === 'width' || p === 'height' || p === 'top' || p === 'right' || p === 'bottom' || p === 'left' || /^margin-(top|right|bottom|left)$/.test(p);
      if (GEO && el && !isSvgEl(el) && sheetsOk && containerGeometry(el, p)) {
        if ((p === 'width' || p === 'height') && !isRoot && !sizeMatters(el, p)) continue;
        if (/^(top|right|bottom|left)$/.test(p) && !sizeMatters(el, p)) continue;
        if (/^margin-/.test(p) && v !== '0px' && isAuto(el, p)) v = 'auto';
        (p === 'width' || p === 'height' ? geoOut : out).push(`${p}:${v}`); continue;
      }
      if (GEO && el && !isSvgEl(el) && sheetsOk && !(isRoot && (p === 'width' || p === 'height'))) {
        const dv = declared(el, p);
        if (!dv) continue; // 作者没写:交给浏览器默认(复位后与 mock 一致)
        // 字面值原样用(含 % / em / auto / fit-content);带变量、rem、视口单位的,用 mock 里算好的像素
        if (!/var\(|rem|vh|vw|vmin|vmax|dvh|svh|lvh|cq[whib]|env\(/.test(dv)) v = dv;
        (p === 'width' || p === 'height' ? geoOut : out).push(`${p}:${v}`); continue;
      } else {
        if (p === 'height' && !keepH) continue;
        if (p === 'width' && !keepW) continue;
        if ((p === 'top' || p === 'right' || p === 'bottom' || p === 'left') && cs.position !== 'static' && el && !sizeMatters(el, p)) continue;
      }
      if (CURRENT.has(p) && v === cs.color && def[p] === def.color) continue;
      const inh = inheritedProbe.has(p);
      // 根元素:可继承属性一律显式写出 —— 复位(all:revert)会让它们从宿主页面继承,站点正文的字距、字体特性会渗进图里
      if (isRoot) { if (!inh && v === def[p]) continue; }
      else if (inh) { if (parentCs && v === parentCs.getPropertyValue(p) && !uaSets(def, p, el)) continue; }
      else if (v === def[p] && !(el && /^min-(width|height)$/.test(p) && inFlexOrGrid(el))) continue;
      if (el && !lazy && /^margin-(top|right|bottom|left)$/.test(p) && v !== '0px' && isAuto(el, p)) v = 'auto';
      if (v.includes('url(')) v = await fixUrls(v);
      (p === 'width' || p === 'height' ? geo : out).push(`${p}:${v}`);
    }
    return { decl: out.join(';'), geo: geo.join(';') };
  };

  const walk = async (el, parentCs, isRoot) => {
    if (el.nodeType === 3) return document.createTextNode(el.nodeValue);
    // 带 srcdoc 的 iframe(设计工作室的画布就是一份完整的 HTML 文档)原样保留为 iframe:内容是它自己的文档,
    // 不归这里的样式比对管;sandbox 置空,图里不跑任何脚本。src 指向别处的 iframe 仍然跳过。
    const keepFrame = el.nodeType === 1 && el.tagName === 'IFRAME' && el.hasAttribute('srcdoc');
    if (el.nodeType !== 1 || (SKIP.has(el.tagName) && !keepFrame)) return null;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return null;
    const isSvg = el.namespaceURI === 'http://www.w3.org/2000/svg';
    const tag = isSvg ? el.tagName : (RENAME[el.tagName] || el.tagName.toLowerCase());
    const out = isSvg ? document.createElementNS('http://www.w3.org/2000/svg', el.tagName) : document.createElement(tag);
    for (const a of el.attributes) {
      if (/^on/i.test(a.name) || a.name === 'id' || a.name === 'class' || a.name === 'style' || a.name.startsWith('data-')) continue;
      out.setAttribute(a.name, a.value);
    }
    if (isSvg && el.tagName === 'svg' && el.getAttribute('id') == null) {}
    if (el.id && isSvg) out.setAttribute('id', `${slug}--${el.id}`); // svg 内部 <use>/marker 引用要保住 id
    if (!isSvg && tag === 'a') out.setAttribute('href', '#');
    if (el.tagName === 'IMG') { out.setAttribute('src', await toDataUrl(el.currentSrc || el.src)); out.removeAttribute('srcset'); out.removeAttribute('loading'); }
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) out.setAttribute('checked', ''); } else out.setAttribute('value', el.value); if (el.tagName === 'TEXTAREA') out.textContent = el.value; }
    if (el.tagName === 'OPTION') { if (el.selected) out.setAttribute('selected', ''); else out.removeAttribute('selected'); } // 脚本改过的选中项只在属性里留不住
    // 滚动位置不是样式:记在属性上,由图页的 FIT 脚本加载后还原(mock 里滚到底的对话列,移植后仍停在同一处)
    if (!isSvg && (el.scrollTop > 0 || el.scrollLeft > 0)) out.setAttribute('data-mp-scroll', `${el.scrollTop},${el.scrollLeft}`);
    if (el.tagName === 'CANVAS') { const img = document.createElement('img'); img.src = el.toDataURL('image/png'); out.replaceWith?.(img); }
    if (el.tagName === 'IFRAME') { out.setAttribute('sandbox', ''); out.removeAttribute('src'); }
    const defTag = isSvg ? el.tagName : tag;
    const { decl, geo } = await styleDecl(cs, defaults(defTag, isSvg ? 'svg' : 'html'), parentCs, isRoot, el);
    const cls = [classFor(decl)];
    if (geo) out.setAttribute('style', geo);
    for (const ps of ['::before', '::after']) {
      const pcs = getComputedStyle(el, ps);
      const content = pcs.getPropertyValue('content');
      if (!content || content === 'none' || content === 'normal') continue;
      const { decl: pdd, geo: pg } = await styleDecl(pcs, defaults('span', 'html', ps), cs, false);
      const pd = [pdd, pg].filter(Boolean).join(';');
      const pc = `p${pseudoN++}`; cls.push(pc);
      pseudoRules.push(`.${pc}${ps}{content:${content};${pd}}`);
    }
    const c = cls.filter(Boolean).join(' '); if (c) out.setAttribute('class', c);
    fonts.add(cs.fontFamily);
    // svg <use> 指向的 id 跟着加前缀
    if (isSvg) for (const a of ['href', 'xlink:href', 'fill', 'stroke', 'marker-end', 'marker-start', 'clip-path', 'mask', 'filter']) {
      // 只有 href 的裸 #id 是引用；fill/stroke 的 #eee、#fff 是颜色，只改 url(#id)
      const v = out.getAttribute(a); if (v && v.includes('#')) out.setAttribute(a, (/href$/.test(a) ? v.replace(/^#([A-Za-z][\w:-]*)$/, `#${slug}--$1`) : v).replace(/url\(#([^)]+)\)/, (m, id) => (id.startsWith(slug) ? m : `url(#${slug}--${id})`)));
    }
    if (el.shadowRoot) for (const ch of el.shadowRoot.childNodes) { const n = await walk(ch, cs, false); if (n) out.appendChild(n); }
    if (el.tagName !== 'TEXTAREA' && el.tagName !== 'CANVAS') for (const ch of el.childNodes) { const n = await walk(ch, cs, false); if (n) out.appendChild(n); }
    if (el.tagName === 'CANVAS') { const img = document.createElement('img'); img.src = el.toDataURL('image/png'); img.className = out.className; return img; }
    return out;
  };

  const rect = root.getBoundingClientRect();
  const node = await walk(root, null, true);
  // <use href="#x"> 指向的图标定义常在选区之外(页首的 sprite):把被引用到的定义连同它们的引用链一起带进来
  const need = new Set(); const queue = [...root.querySelectorAll('use')].map((u) => (u.getAttribute('href') || u.getAttribute('xlink:href') || '').slice(1));
  while (queue.length) { const id = queue.pop(); if (!id || need.has(id)) continue; const d = document.getElementById(id); if (!d || root.contains(d)) continue; need.add(id);
    d.querySelectorAll('use').forEach((u) => queue.push((u.getAttribute('href') || u.getAttribute('xlink:href') || '').slice(1))); }
  if (need.size) {
    const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sprite.setAttribute('width', '0'); sprite.setAttribute('height', '0'); sprite.setAttribute('aria-hidden', 'true');
    sprite.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
    const defs = sprite.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'defs'));
    for (const id of need) {
      const c = document.getElementById(id).cloneNode(true);
      [c, ...c.querySelectorAll('[id]')].forEach((e) => e.id && e.setAttribute('id', `${slug}--${e.id}`));
      c.querySelectorAll('use').forEach((u) => { for (const a of ['href', 'xlink:href']) { const v = u.getAttribute(a); if (v && v.startsWith('#')) u.setAttribute(a, `#${slug}--${v.slice(1)}`); } });
      defs.appendChild(c);
    }
    node.insertBefore(sprite, node.firstChild);
  }
  ifr.remove();
  node.classList.add('mp-root');
  const width = Math.ceil(rect.width);
  return { html: node.outerHTML, css: [...rules, ...pseudoRules].join('\n'), width, height: Math.ceil(rect.height), fonts: [...fonts].slice(0, 6), nodes: root.querySelectorAll('*').length };
};

async function port(browser, s) {
  const ctx = await browser.newContext({ viewport: { width: s.width || 1440, height: s.height || 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  // src 可以是 http(s) 地址:前端开发预览台(`?preview=<key>`,真实组件 + 合成数据)。只在本地 vite dev 下可重生成。
  const live = /^https?:\/\//.test(s.src);
  await page.goto((live ? s.src : pathToFileURL(path.resolve(REPO, s.src)).href) + (s.hash || ''), { waitUntil: live ? 'networkidle' : 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  // 可选 css:只用来把 mock 的视口级外框(position:fixed; inset:0)钉成同尺寸的普通块,否则移植后会脱离图框;不许改界面本身。
  if (s.css) await page.addStyleTag({ content: s.css });
  for (const c of s.clicks || []) { await page.locator(c).first().click({ timeout: 5000 }); await page.waitForTimeout(250); }
  await page.waitForTimeout(s.waitMs ?? 500);
  // 可选 unfix:mock 的面板若是 position:fixed(全屏应用常见),原样搬进正文会钉在读者的视口上、盖住整页。
  // 搬之前把选中块内的 fixed 改成 absolute,选中块自身改成同尺寸的 relative 块,画面不变,只是留在图框里。
  if (s.unfix) await page.evaluate((sel) => {
    const root = document.querySelector(sel); if (!root) return;
    const r = root.getBoundingClientRect();
    for (const el of root.querySelectorAll('*')) if (getComputedStyle(el).position === 'fixed') el.style.setProperty('position', 'absolute', 'important');
    const set = (k, v) => root.style.setProperty(k, v, 'important');
    set('position', 'relative'); set('inset', 'auto'); set('margin', '0'); set('overflow', 'hidden');
    set('width', `${Math.round(r.width || innerWidth)}px`); set('height', `${Math.round(r.height || innerHeight)}px`);
  }, s.selector);
  try { return await page.evaluate(portInPage, [s.selector, s.slug]); } finally { await ctx.close(); }
}

// 按正文栏宽度等比缩放:图按 mock 原始宽度排版,再整体 transform 缩放到容器宽(不放大)。
// 不用 CSS zoom:zoom 会在分数字号下重新排字,文字比框宽一点点就折行;transform 只缩画面,排版与 mock 逐像素一致。
const FIT_SCRIPT = `(function(){function fit(){document.querySelectorAll('.mp-stage').forEach(function(st){var r=st.querySelector('.mp-root');if(!r)return;var w=+st.getAttribute('data-w')||r.scrollWidth;var z=Math.min(1,st.clientWidth/w);r.style.zoom='';r.style.transformOrigin='0 0';r.style.transform=z<1?'scale('+z+')':'';st.style.height=Math.ceil(r.offsetHeight*z)+'px';st.querySelectorAll('[data-mp-scroll]').forEach(function(e){var v=e.getAttribute('data-mp-scroll').split(',');e.scrollTop=+v[0];e.scrollLeft=+v[1];});});}
if(document.readyState!=='loading')fit();else document.addEventListener('DOMContentLoaded',fit);window.addEventListener('resize',fit);window.addEventListener('load',fit);})();`;

function figureHtml(s, r) {
  const where = [s.hash || '', s.clicks?.length ? `点击 ${s.clicks.join(' → ')}` : '', s.selector].filter(Boolean).join(' · ');
  const noteText = [s.caption ? `${s.caption.replace(/[。.\s]+$/, '')}。` : '', (/^https?:\/\//.test(s.src) ? `产品组件真实渲染(开发预览台,合成数据):${s.src.replace(/^https?:\/\/[^/?]+/, '')}${where ? ` ${where}` : ''}。` : `原型界面(mock,非产品界面),从原型 HTML 原样移植:${s.src}${where ? ` ${where}` : ''}。`)].filter(Boolean).join(' ');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(s.title)}</title>
<style>${BASE_STYLE}
  .mp-stage{border:1px solid var(--line-2);background:#fff;padding:0;margin:0;overflow:hidden;color-scheme:light}
  /* 复位:优先级压到与 .sN 同级(:where 不计分),写在它们前面,于是类规则胜出;svg 子元素不复位(会抹掉 d/stroke 等表现属性) */
  .mp-stage :where(.mp-root){all:revert}
  .mp-stage :where(.mp-root *:not(svg *)){all:revert}
  .mp-root{width:${r.width}px;pointer-events:none;color-scheme:light}
  .mp-root svg{max-width:none}
${r.css}
</style></head><body><div class="page">
<h1>${esc(s.title)}</h1>
<p class="sub">${esc(s.sub || `原型界面 · ${path.basename(s.src)}`)}</p>
<figure class="mp-stage" data-w="${r.width}">${r.html.replace(/\*/g, '&#42;')}</figure>
<p class="note">${esc(noteText)}</p>
</div><script>${FIT_SCRIPT}</script></body></html>
`;
}

// 页面里 fetch 跨域图片会被 CORS 拦下（真实小程序用的 CDN 图标），留着外链图离线就不显示：在 Node 里补抓成 data URI
const remoteCache = new Map();
async function inlineRemote(html) {
  const urls = [...new Set([...html.matchAll(/src="(https?:\/\/[^"]+)"/g)].map((m) => m[1]))];
  for (const u of urls) {
    if (!remoteCache.has(u)) {
      try {
        const res = await fetch(u.replace(/&amp;/g, '&'));
        if (!res.ok) throw new Error(String(res.status));
        let type = (res.headers.get('content-type') || '').split(';')[0];
        if (!type.startsWith('image/')) type = /\.svg(\?|$)/i.test(u) ? 'image/svg+xml' : /\.jpe?g(\?|$)/i.test(u) ? 'image/jpeg' : 'image/png';
        remoteCache.set(u, `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`);
      } catch { remoteCache.set(u, u); }
    }
    html = html.split(`src="${u}"`).join(`src="${remoteCache.get(u)}"`);
  }
  return html;
}

function writeAtomic(file, text) { const tmp = `${file}.tmp-${process.pid}`; fs.writeFileSync(tmp, text); fs.renameSync(tmp, file); }

async function runSpecs(specs) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files'] }); // file:// 下才能读到外链样式表的规则
  try {
    const out = [];
    for (const s of specs) {
      if (!s.slug || !s.title || !s.src || !s.selector) throw new Error('每条需要 src / slug / title / selector');
      const r = await port(browser, s);
      r.html = await inlineRemote(r.html);
      const html = figureHtml(s, r);
      writeAtomic(path.join(HERE, `${s.slug}.html`), html);
      out.push({ slug: s.slug, kb: Math.round(html.length / 1024), w: r.width, h: r.height, nodes: r.nodes, classes: r.css.split('\n').length, fonts: r.fonts });
    }
    return out;
  } finally { await browser.close(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (opt('batch')) console.log(JSON.stringify(await runSpecs(JSON.parse(fs.readFileSync(opt('batch'), 'utf8'))), null, 1));
  else if (opt('src')) console.log(JSON.stringify(await runSpecs([{ src: opt('src'), slug: opt('slug'), title: opt('title'), sub: opt('sub'), caption: opt('caption'), hash: opt('hash'), clicks: opts('click'), selector: opt('selector'), width: Number(opt('width')) || undefined }]), null, 1));
  else { console.error('用法见文件头注释'); process.exit(2); }
}
