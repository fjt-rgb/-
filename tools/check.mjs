#!/usr/bin/env node
/**
 * 静态检查：JS 语法、JSON 可解析、usingComponents 路径存在、wxml 用到的自定义标签已声明、
 * 页面四件套齐全、禁止密钥样式字串。用法：node tools/check.mjs [子目录]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const mp = path.join(root, 'miniprogram');
const only = process.argv[2] ? path.join(mp, process.argv[2]) : mp;
const errs = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(only);
const NATIVE = new Set('view scroll-view swiper swiper-item movable-area movable-view cover-view cover-image icon text rich-text progress button checkbox checkbox-group form input label picker picker-view picker-view-column radio radio-group slider switch textarea navigator image video camera live-player live-pusher map canvas web-view ad official-account open-data editor page-meta navigation-bar block template import include slot wxs match-media page-container share-element keyboard-accessory root-portal grid-view list-view sticky-header sticky-section channel-video voip-room ww-open-data'.split(' '));
const app = JSON.parse(fs.readFileSync(path.join(mp, 'app.json'), 'utf8'));
const globalComps = Object.keys(app.usingComponents || {});

for (const f of files) {
  const rel = path.relative(mp, f);
  if (f.endsWith('.js')) {
    try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { errs.push(`语法 ${rel}: ${String(e.stderr).split('\n').slice(0, 5).join(' ')}`); }
    const src = fs.readFileSync(f, 'utf8');
    if (/(secret|password|token)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}['"]/i.test(src)) errs.push(`疑似密钥 ${rel}`);
    for (const m of src.matchAll(/require\(['"](\.[^'"]+)['"]\)/g)) {
      let t = path.resolve(path.dirname(f), m[1]);
      if (!fs.existsSync(t) && !fs.existsSync(t + '.js') && !fs.existsSync(path.join(t, 'index.js'))) errs.push(`require 不存在 ${rel}: ${m[1]}`);
    }
  }
  if (f.endsWith('.json')) {
    let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { errs.push(`JSON ${rel}`); continue; }
    if (rel === 'app.json' || rel === 'sitemap.json' || rel.includes('project')) continue;
    const base = f.slice(0, -5);
    const isPageOrComp = fs.existsSync(base + '.wxml');
    if (!isPageOrComp) continue;
    if (!fs.existsSync(base + '.js')) errs.push(`缺 js ${rel}`);
    const comps = { ...(j.usingComponents || {}) };
    for (const [tag, p] of Object.entries(comps)) {
      if (p.startsWith('plugin://')) continue;
      const t = p.startsWith('/') ? path.join(mp, p) : path.resolve(path.dirname(f), p);
      if (!fs.existsSync(t + '.js') && !fs.existsSync(path.join(t, 'index.js'))) errs.push(`组件不存在 ${rel}: ${tag} → ${p}`);
    }
    const wxml = fs.readFileSync(base + '.wxml', 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{[\s\S]*?\}\}/g, 'X');
    const declared = new Set([...Object.keys(comps), ...globalComps, ...Object.keys(j.componentGenerics || {})]);
    for (const m of wxml.matchAll(/<([a-z][a-z0-9-]*)[\s/>]/g)) {
      const tag = m[1];
      if (!NATIVE.has(tag) && !declared.has(tag)) errs.push(`未声明组件 ${rel.replace('.json', '.wxml')}: <${tag}>`);
    }
    const T = '(view|text|block|scroll-view|picker|button|swiper|swiper-item|label|navigator|form)';
    const tags = (wxml.match(new RegExp(`<${T}(?=[\\s/>])`, 'g')) || []).length;
    const closes = (wxml.match(/<\/(view|text|block|scroll-view|picker|button|swiper|swiper-item|label|navigator|form)>/g) || []).length;
    const selfClose = (wxml.match(new RegExp(`<${T}(?=[\\s/>])[^>]*\\/>`, 'g')) || []).length;
    if (tags !== closes + selfClose) errs.push(`标签不配对 ${rel.replace('.json', '.wxml')}: 开 ${tags} 闭 ${closes + selfClose}`);
  }
}
// 引入 behaviors 却没挂到 Page / Component 上（运行时 this.reload 不存在）
for (const f of files.filter((x) => x.endsWith('.js'))) {
  const src = fs.readFileSync(f, 'utf8');
  const m = src.match(/const (\w+) = require\(['"][./]*behaviors\/[\w-]+['"]\)/);
  if (m && !new RegExp(`behaviors:\\s*\\[[^\\]]*\\b${m[1]}\\b`).test(src)) errs.push(`${path.relative(mp, f)}: 引入了 ${m[1]} 但未写入 behaviors`);
}

// 自定义组件契约：bind:xxx 必须是组件 triggerEvent 过的事件；slot="x" 必须是组件声明的具名插槽
const compInfo = new Map();
function getComp(abs) {
  if (compInfo.has(abs)) return compInfo.get(abs);
  let info = null;
  if (fs.existsSync(abs + '.js')) {
    const js = fs.readFileSync(abs + '.js', 'utf8');
    const wx = fs.existsSync(abs + '.wxml') ? fs.readFileSync(abs + '.wxml', 'utf8') : '';
    const events = new Set([...js.matchAll(/triggerEvent\(\s*['"`]([\w-]+)['"`]/g)].map((m) => m[1]));
    // 动态事件名（triggerEvent(变量)）无法静态判断：不校验事件
    const dynamic = /triggerEvent\(\s*[^'"`\s]/.test(js);
    const slots = new Set([...wx.matchAll(/<slot\s+name="([\w-]+)"/g)].map((m) => m[1]));
    // 组件内再用自定义组件转发的事件 / 插槽也算（behaviors 等）
    // properties 块的一级键（按缩进取）
    // properties 对象的顶层键：从 `properties: {` 起按括号深度扫描（忽略字符串）
    let props = null;
    const at = js.search(/\bproperties\s*:\s*\{/);
    if (at >= 0) {
      props = new Set();
      let k = js.indexOf('{', at) + 1; let depth = 1; let token = ''; let q = null;
      for (; k < js.length && depth > 0; k++) {
        const c = js[k];
        if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
        if (c === '"' || c === "'" || c === '`') { q = c; continue; }
        if (c === '/' && js[k + 1] === '/') { k = js.indexOf('\n', k); continue; }
        if (c === '/' && js[k + 1] === '*') { k = js.indexOf('*/', k) + 1; continue; }
        if (c === '{' || c === '[' || c === '(') depth++;
        else if (c === '}' || c === ']' || c === ')') depth--;
        else if (depth === 1 && c === ':' && /^\s*\w+\s*$/.test(token)) props.add(token.trim());
        if (depth === 1 && (c === ',' || c === '{')) token = ''; else if (depth === 1 && c !== ':') token += c;
        if (depth === 1 && c === ':') token = '';
      }
    }
    info = { events, dynamic, slots, props, behaviors: /behaviors\s*:/.test(js), externalClasses: /externalClasses/.test(js) };
  }
  compInfo.set(abs, info);
  return info;
}
const NATIVE_EVENTS = new Set(['tap', 'longpress', 'longtap', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'transitionend', 'animationend']);
for (const f of files.filter((x) => x.endsWith('.wxml'))) {
  const base = f.slice(0, -5);
  if (!fs.existsSync(base + '.json')) continue;
  let using = {};
  try { using = JSON.parse(fs.readFileSync(base + '.json', 'utf8')).usingComponents || {}; } catch (e) { continue; }
  const wxml = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const usedSlots = new Map();
  for (const [tag, ref] of Object.entries(using)) {
    if (ref.startsWith('plugin://')) continue;
    const abs = ref.startsWith('/') ? path.join(mp, ref) : path.resolve(path.dirname(f), ref);
    const info = getComp(abs);
    if (!info) continue;
    const re = new RegExp(`<${tag}(?=[\\s/>])((?:[^>"]|"[^"]*")*)>`, 'g');
    for (const m of wxml.matchAll(re)) {
      for (const b of m[1].matchAll(/\b(?:bind|catch):?([\w-]+)=/g)) {
        const ev = b[1];
        if (info.dynamic || NATIVE_EVENTS.has(ev) || info.events.has(ev)) continue;
        errs.push(`${path.relative(mp, f)}: <${tag}> 没有事件 ${ev}（组件只发 ${[...info.events].join(' / ') || '无'}）`);
      }
      if (info.props && !info.behaviors) {
        for (const a of m[1].replace(/"[^"]*"/g, '""').replace(/'[^']*'/g, "''").matchAll(/(?:^|\s)([a-zA-Z][\w-]*)(?==|\s|\/?$)/g)) {
          const name = a[1];
          if (/^(class|style|id|hidden|slot)$|^(data|bind|catch|mut-bind|capture-bind|capture-catch|mark|generic|wx)\b/.test(name)) continue;
          if (/^(bind|catch)/.test(name)) continue;
          const camel = name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
          if (info.props.has(camel)) continue;
          if (info.externalClasses && /-class$/.test(name)) continue;
          errs.push(`${path.relative(mp, f)}: <${tag}> 没有属性 ${name}`);
        }
      }
      if (!usedSlots.has(tag)) usedSlots.set(tag, info);
    }
  }
  // slot="x"：页面里出现具名插槽，至少要有一个用到的组件声明了它
  for (const m of wxml.matchAll(/\sslot="([\w-]+)"/g)) {
    const ok = [...usedSlots.values()].some((i) => i.slots.has(m[1]));
    if (!ok && usedSlots.size) errs.push(`${path.relative(mp, f)}: 具名插槽 slot="${m[1]}" 没有组件声明`);
  }
}

// 用开发者工具自带的 wcc / wcsc 编译每个 wxml / wxss（能发现 wx:else 配对等正则查不到的编译错误）
const WCC_DIR = '/Applications/wechatwebdevtools.app/Contents/Resources/app.asar.unpacked/node_modules/wcc-exec';
if (fs.existsSync(path.join(WCC_DIR, 'wcc'))) {
  for (const f of files) {
    const rel = path.relative(mp, f);
    const tool = f.endsWith('.wxml') ? ['wcc', ['-d', rel]] : f.endsWith('.wxss') ? ['wcsc', ['-db', rel]] : null;
    if (!tool) continue;
    let outp = '';
    try { outp = execFileSync(path.join(WCC_DIR, tool[0]), tool[1], { cwd: mp, stdio: 'pipe', maxBuffer: 64 << 20 }).toString(); } catch (e) { outp = String(e.stdout || '') + String(e.stderr || ''); }
    const bad = outp.split('\n').find((l) => (tool[0] === 'wcc' ? /^\S+\.wxml:\d+:\d+:/.test(l) : /error file count: [1-9]|^ERR|error at line/i.test(l)));
    if (bad) {
      // 单文件编译时 wcsc 解析不了相对 @import：自己核对被引文件是否存在
      const imp = bad.match(/path `([^`]+)` not found/) || bad.match(/:\d+:\d+:(\S+\.wxs) not found from/);
      if (imp && fs.existsSync(path.resolve(path.dirname(f), imp[1]))) continue;
      errs.push(`编译 ${rel}: ${bad.trim().slice(0, 200)}`);
    }
  }
} else {
  console.warn('未找到开发者工具 wcc，跳过 wxml / wxss 编译检查');
}
console.log(`检查 ${files.length} 个文件`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log('OK');
