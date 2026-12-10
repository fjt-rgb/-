#!/usr/bin/env node
/**
 * 功能对齐盘点（parity inventory）：老 Taro 版每个页面 ↔ 新原生版页面，比对「接口 · 跳转 · 操作文案」。
 *
 * 老版（规格）：web-wework-connect-mobile/src（app.config 注册页）+ taro-base（taro-base/...）
 *   静态解析：import 绑定 → taro-base/services 类方法（含 ServiceBase 默认方法）/ 本地函数模块 → HTTP 方法 + 路径模板；
 *   调用点字符串实参代入同名形参（seller.getStatistics(id, 'shop') → /shop/statistics）。
 * 新版：miniprogram/（app.json 注册页 + 五个 Tab 组件）
 *   页面静态找 require 绑定的使用点（svc.molds.list(…)、R.detail …），被引用的模块在 vm 沙箱里真实加载，
 *   以「任意值」实参探测执行该函数，拦截 utils/request 记录实际 URL / 方法（不发网络请求）。
 * 映射：docs/design/99-appendix/page-map-all.md（节点 / 范围）+ 各节点架构「原生路由」「原页面去向」表 + 同路径回落 + tools/parity/manual.json。
 *
 * 输出：tools/parity/out/inventory.json · docs/design/99-appendix/parity-ledger.md · stdout 摘要
 * 用法：node tools/parity/scan.mjs   （环境变量 OLD_SRC / TARO_BASE 可覆盖老仓库路径）
 * 无第三方依赖；不改应用代码；人工填写的「状态」保存在 tools/parity/manual.json，台账里改的状态下次运行会回收进去。
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { AsyncLocalStorage } from 'node:async_hooks';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../..');
const MP = path.join(ROOT, 'miniprogram');
const OLD_SRC = process.env.OLD_SRC || '/Users/neo/git/web-wework-connect-mobile_20260826/src';
const TARO_BASE = process.env.TARO_BASE || '/Users/neo/git/taro-base_20260826';
const DOCS = path.join(ROOT, 'docs/design');
const OUT_DIR = path.join(HERE, 'out');
const LEDGER = path.join(DOCS, '99-appendix/parity-ledger.md');
const MANUAL = path.join(HERE, 'manual.json');
const LEDGER_STATE = path.join(HERE, 'out/ledger-status.json'); // 上次写进台账的状态，用来判断是台账被改还是 manual.json 被改
const TODAY = '2026-12-09';

const rd = (f) => fs.readFileSync(f, 'utf8');
const exists = (f) => { try { return fs.statSync(f).isFile(); } catch { return false; } };
const rel = (f) => (f.startsWith(OLD_SRC) ? 'old:' + path.relative(OLD_SRC, f)
  : f.startsWith(TARO_BASE) ? 'taro-base/' + path.relative(TARO_BASE, f)
    : f.startsWith(MP) ? path.relative(MP, f) : f);

// ════════════════════════════════════════════════════════════════════════════
// 一 · 文本工具（去注释、括号配对、顶层切分、字面量）
// ════════════════════════════════════════════════════════════════════════════
function skipString(s, i) {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) {
    const c = s[j];
    if (c === '\\') { j++; continue; }
    if (c === q) return j + 1;
    if (c === '\n') return i + 1; // 未闭合（多为 JSX 文本里的撇号）：当普通字符
  }
  return i + 1;
}
function skipTemplate(s, i) {
  for (let j = i + 1; j < s.length; j++) {
    const c = s[j];
    if (c === '\\') { j++; continue; }
    if (c === '`') return j + 1;
    if (c === '$' && s[j + 1] === '{') { j = findClose(s, j + 1); continue; }
  }
  return s.length;
}
function findClose(s, i) {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '"' || c === "'") { j = skipString(s, j) - 1; continue; }
    if (c === '`') { j = skipTemplate(s, j) - 1; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) return j; }
  }
  return s.length - 1;
}
function skipRegex(s, i) {
  let inClass = false;
  for (let j = i + 1; j < s.length; j++) {
    const c = s[j];
    if (c === '\n') return -1;
    if (c === '\\') { j++; continue; }
    if (c === '[') inClass = true;
    else if (c === ']') inClass = false;
    else if (c === '/' && !inClass) { let k = j + 1; while (/[a-z]/.test(s[k] || '')) k++; return k; }
  }
  return -1;
}
/** 去掉 // 与 /* *\/ 注释（含 JSX {/* *\/}），保留字符串、模板与正则字面量 */
function stripComments(s) {
  let out = ''; let prev = '';
  for (let i = 0; i < s.length;) {
    const c = s[i]; const d = s[i + 1];
    if (c === '/' && d === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; out += ' '; continue; }
    if (c === '"' || c === "'") { const j = skipString(s, i); out += s.slice(i, j); i = j; prev = c; continue; }
    if (c === '`') { const j = skipTemplate(s, i); out += s.slice(i, j); i = j; prev = '`'; continue; }
    if (c === '/' && (prev === '' || '(,=:[!&|?{};+-*%<>~^'.includes(prev))) {
      const j = skipRegex(s, i);
      if (j > 0) { out += s.slice(i, j); i = j; prev = '/'; continue; }
    }
    out += c; if (!/\s/.test(c)) prev = c; i++;
  }
  return out;
}
/** 顶层按分隔符切分（括号、字符串、模板内不切） */
function splitTop(s, sep) {
  const parts = []; let depth = 0; let last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") { i = skipString(s, i) - 1; continue; }
    if (c === '`') { i = skipTemplate(s, i) - 1; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (depth === 0 && c === sep) {
      if (sep === '+' && (s[i + 1] === '+' || s[i - 1] === '+' || s[i + 1] === '=')) continue;
      if (sep === '=' && (s[i + 1] === '=' || s[i + 1] === '>' || '!<>='.includes(s[i - 1]))) continue;
      parts.push(s.slice(last, i)); last = i + 1;
    }
  }
  parts.push(s.slice(last));
  return parts;
}
function indexTop(s, ch) {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") { i = skipString(s, i) - 1; continue; }
    if (c === '`') { i = skipTemplate(s, i) - 1; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (depth === 0 && c === ch) return i;
  }
  return -1;
}
/** 读一个表达式到顶层 ; 或语句结束换行 */
function readExpr(s, i) {
  let j = i; let lastSig = '';
  for (; j < s.length; j++) {
    const c = s[j];
    if (c === '"' || c === "'") { j = skipString(s, j) - 1; lastSig = c; continue; }
    if (c === '`') { j = skipTemplate(s, j) - 1; lastSig = '`'; continue; }
    if (c === '(' || c === '[' || c === '{') { j = findClose(s, j); lastSig = ')'; continue; }
    if (c === ';' || c === ')' || c === '}' || c === ']') break;
    if (c === ',' ) break;
    if (c === '\n') {
      const next = s.slice(j + 1).match(/^\s*(\S)/);
      if (!'+-*/?:.,=&|('.includes(lastSig) && !(next && '.?:+'.includes(next[1]))) break;
    }
    if (!/\s/.test(c)) lastSig = c;
  }
  return s.slice(i, j).trim();
}
function literal(expr) {
  const e = (expr || '').trim();
  if (/^'(?:[^'\\]|\\.)*'$/.test(e) || /^"(?:[^"\\]|\\.)*"$/.test(e)) return e.slice(1, -1);
  if (/^`[^`$]*`$/.test(e)) return e.slice(1, -1);
  return null;
}
const snip = (s, n = 90) => s.replace(/\s+/g, ' ').trim().slice(0, n);

// ════════════════════════════════════════════════════════════════════════════
// 二 · URL 求值与归一
// ════════════════════════════════════════════════════════════════════════════
/**
 * env: { consts: {name: value}, params: [names], localDefs: {name: expr}, thisUrl }
 * 返回字符串（未知片段 = '{}'，形参 = '{{p:name}}'）或 null（整体无法静态求值）
 */
function evalStr(expr, env, depth = 0) {
  if (depth > 8 || expr == null) return null;
  let e = expr.trim().replace(/\s+as\s+[\w.<>[\]|]+\s*$/, '').replace(/!$/, '');
  if (!e) return null;
  while (e[0] === '(' && findClose(e, 0) === e.length - 1) e = e.slice(1, -1).trim();
  const plus = splitTop(e, '+');
  if (plus.length > 1) {
    const vals = plus.map((p) => evalStr(p, env, depth + 1));
    if (vals.every((v) => v == null)) return null;
    return vals.map((v) => (v == null ? '{}' : v)).join('');
  }
  const lit = literal(e);
  if (lit != null) return lit;
  if (/^['"]/.test(e)) return null;
  if (e[0] === '`' && e[e.length - 1] === '`') return evalTemplate(e, env, depth);
  if (indexTop(e, '?') > 0) return null; // 三元：静态不选分支
  const m = e.match(/^([A-Za-z_$][\w$]*)((?:\s*\??\.\s*[A-Za-z_$][\w$]*|\[\s*['"][^'"]+['"]\s*\])*)(\.replace\(.*\)|\.trim\(\))?$/s);
  if (m) {
    const props = [...m[2].matchAll(/[A-Za-z_$][\w$]*|['"][^'"]+['"]/g)].map((x) => x[0].replace(/['"]/g, ''));
    return lookup(m[1], props, env, depth);
  }
  return null;
}
function evalTemplate(t, env, depth = 0) {
  let out = '';
  for (let i = 1; i < t.length - 1; i++) {
    const c = t[i];
    if (c === '\\') { out += t[i + 1]; i++; continue; }
    if (c === '$' && t[i + 1] === '{') {
      const e = findClose(t, i + 1);
      const v = evalStr(t.slice(i + 2, e), env, depth + 1);
      out += v == null ? '{}' : v;
      i = e; continue;
    }
    out += c;
  }
  return out;
}
function lookup(name, props, env, depth) {
  if (name === 'this' && props[0] === 'url' && env.thisUrl != null) return env.thisUrl;
  if (env.params && env.params.includes(name)) return props.length ? null : `{{p:${name}}}`;
  if (env.localDefs && env.localDefs[name] != null && !props.length) return evalStr(env.localDefs[name], { ...env, localDefs: { ...env.localDefs, [name]: null } }, depth + 1);
  if (env.consts && Object.prototype.hasOwnProperty.call(env.consts, name)) {
    let v = env.consts[name];
    for (const p of props) { if (v == null || (typeof v !== 'object' && typeof v !== 'function')) return null; try { v = v[p]; } catch { return null; } }
    return typeof v === 'string' ? v : null;
  }
  if (env.localDefs && env.localDefs[name] != null && props.length) return null;
  return null;
}
const SVC_RE = /\/(sc|uc|bc|tc|cc|mc|pc|xc)\/v\d+(?=\/|$)/;
/** 路径归一：去域名与查询串；/sellers/{任意} → /sellers/{sellerId}；其余 {…} → {} */
function normPath(raw) {
  if (raw == null) return null;
  let p = String(raw).replace(/\{\{p:[^}]*\}\}/g, '{}').split(/[?#]/)[0];
  const m = p.match(SVC_RE);
  if (m) p = p.slice(m.index);
  else if (/^https?:/.test(p)) return 'EXT:' + p.replace(/^https?:\/\/[^/]+/, '');
  else if (!p.startsWith('/')) return null;
  p = p.replace(/undefined|null|NaN|\[object Object\]|\$[A-Za-z]\w*/g, '{}');
  p = p.replace(/\{(?!sellerId\})[^{}/]*\}/g, '{}').replace(/(\{\})+/g, '{}');
  p = p.replace(/\/sellers\/\{\}(?=\/|$)/, '/sellers/{sellerId}');
  p = p.replace(/\/{2,}/g, '/').replace(/\/$/, '');
  if (!SVC_RE.test(p)) return null;
  return p;
}
const PREFIX = [
  ['/sc/v1/sellers/{sellerId}', 'SC:'], ['/sc/v2/sellers/{sellerId}', 'SC2:'], ['/sc/v3/sellers/{sellerId}', 'SC3:'],
  ['/sc/v1', 'sc/v1:'], ['/sc/v2', 'sc/v2:'], ['/bc/v1', 'BC:'], ['/cc/v1', 'CC:'], ['/mc/v1', 'MC:'], ['/mc/v2', 'MC2:'],
  ['/uc/v1', 'UC:'], ['/tc/v1', 'TC:'], ['/pc/v1', 'PC:'], ['/xc/v1', 'XC:'],
];
function display(p) {
  for (const [pre, tok] of PREFIX) if (p === pre || p.startsWith(pre + '/')) return tok + (p.slice(pre.length) || '/');
  return p;
}
function mkEndpoint(method, rawUrl, extra) {
  const path_ = normPath(rawUrl);
  const m = String(method || 'GET').toUpperCase();
  if (!path_) return { unresolved: true, method: m, snippet: extra.snippet || String(rawUrl), via: extra.via, file: extra.file };
  return { key: `${m} ${path_}`, method: m, path: path_, show: `${m} ${display(path_)}`, via: extra.via, file: extra.file, infra: !!extra.infra };
}

// ════════════════════════════════════════════════════════════════════════════
// 三 · 老版（Taro）：服务 / 函数模块静态解析
// ════════════════════════════════════════════════════════════════════════════
function oldApiConsts() {
  const src = rd(path.join(TARO_BASE, 'config/api.ts')).replace(/^import .*$/gm, '').replace(/export const/g, 'const');
  const names = [...src.matchAll(/^const\s+(\w+)/gm)].map((m) => m[1]);
  return new Function(`${src}\nreturn {${names.join(',')}};`)();
}
const OLD_CONSTS = oldApiConsts();

function resolveOld(spec, fromFile) {
  let base;
  if (spec.startsWith('taro-base/')) base = path.join(TARO_BASE, spec.slice(10));
  else if (spec === 'taro-base') base = TARO_BASE;
  else if (spec.startsWith('@/')) base = path.join(OLD_SRC, spec.slice(2));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec);
  else return null;
  for (const ext of ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js', '/index.jsx']) {
    if (exists(base + ext)) return base + ext;
  }
  return null;
}

function parseParams(s) {
  return splitTop(s, ',').map((p) => {
    let x = p.trim().replace(/^\.\.\./, '');
    if (x.startsWith('{') || x.startsWith('[')) return '__destructured';
    x = x.split(/[?:=]/)[0].trim();
    return x;
  }).filter(Boolean);
}
/** 取函数体里的 const/let 定义（第一次出现） */
function localDefsOf(body) {
  const defs = {};
  for (const m of body.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::\s*[\w<>[\]|. ]+)?\s*=(?!=|>)/g)) {
    if (defs[m[1]] != null) continue;
    defs[m[1]] = readExpr(body, m.index + m[0].length);
  }
  return defs;
}
const REQ_CALL_RE = /(?<![\w$.])((?:wx|Taro|util|this)\s*\.\s*)?request\s*(?:<[^()]*?>)?\s*\(/g;
/** 函数体里的 request({url, method}) / wx.request / util.request(url, data, method) 调用 */
function extractRequests(body, env, where) {
  const out = [];
  for (const m of body.matchAll(REQ_CALL_RE)) {
    const open = m.index + m[0].length - 1;
    const close = findClose(body, open);
    const argsSrc = body.slice(open + 1, close);
    const args = splitTop(argsSrc, ',').map((a) => a.trim());
    const call = body.slice(m.index, close + 1);
    let urlExpr = null; let methodExpr = null;
    if ((m[1] || '').startsWith('util')) { urlExpr = args[0]; methodExpr = args[2] || null; }
    else if (args[0] && args[0].startsWith('{')) {
      const obj = parseObject(args[0]);
      urlExpr = obj.url; methodExpr = obj.method || null;
    } else if (args[0]) { urlExpr = args[0]; }
    if (!urlExpr) { out.push({ unresolved: true, snippet: snip(call), where }); continue; }
    const localDefs = { ...(env.localDefs || {}), ...localDefsOf(body) };
    const e2 = { ...env, localDefs };
    const url = evalStr(urlExpr, e2);
    let method = 'GET';
    if (methodExpr) method = evalStr(methodExpr, e2) || '?';
    out.push(url == null ? { unresolved: true, snippet: snip(call), where } : { url, method, where });
  }
  return out;
}
function parseObject(src) {
  const s = src.trim();
  if (!s.startsWith('{')) return {};
  const inner = s.slice(1, findClose(s, 0));
  const o = {};
  for (const part of splitTop(inner, ',')) {
    const p = part.trim();
    if (!p || p.startsWith('...')) continue;
    const k = indexTop(p, ':');
    if (k < 0) { if (/^[\w$]+$/.test(p)) o[p] = p; continue; }
    o[p.slice(0, k).trim().replace(/['"]/g, '')] = p.slice(k + 1).trim();
  }
  return o;
}

/**
 * 非字面量实参的候选值：实参形如 cfg.api / api 时，取同文件里「api: '…'」的字面量（≤15 个）。
 * 用于 seller.getStatistics(id, item.api) / svc.statRows(cfg.api) 这类表驱动调用。
 */
function argCandidates(expr, src) {
  const e = (expr || '').trim();
  const lit = literal(e);
  if (lit != null) return [lit];
  const m = e.match(/^[\w$.?]*?([A-Za-z_$][\w$]*)$/);
  if (!m || /^(id|data|params|param|res|item|e|opt|options|query)$/.test(m[1])) return null;
  const vals = new Set();
  for (const x of src.matchAll(new RegExp(`(?:^|[{,\\s])['"]?${m[1]}['"]?\\s*:\\s*(['"\`])([^'"\`$]+)\\1`, 'g'))) vals.add(x[2]);
  return vals.size && vals.size <= 15 ? [...vals] : null;
}
/** 把每个位置的候选展开成若干组实参（只展开第一个有多候选的位置，防爆炸） */
function expandArgs(argExprs, src, toValue) {
  const cands = argExprs.map((a) => argCandidates(a, src));
  const base = argExprs.map((a, i) => (cands[i] && cands[i].length === 1 ? toValue(cands[i][0]) : toValue(null, a)));
  const pos = cands.findIndex((c) => c && c.length > 1 && literal(argExprs[cands.indexOf(c)]) == null);
  if (pos < 0) return [base];
  return cands[pos].map((v) => { const x = base.slice(); x[pos] = toValue(v); return x; });
}
const oldModCache = new Map();
/** 解析模块：类（方法）、导出函数、默认导出、模块级常量、import 绑定 */
function parseOldModule(file) {
  if (oldModCache.has(file)) return oldModCache.get(file);
  const mod = { file, classes: {}, fns: {}, defaultExport: null, named: {}, consts: {}, imports: {} };
  oldModCache.set(file, mod);
  let src;
  try { src = stripComments(rd(file)); } catch { return mod; }
  mod.src = src;
  mod.imports = parseImports(src, file);
  // 模块级常量（字符串表达式，供 URL 求值）
  for (const m of src.matchAll(/^(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::\s*[^=\n]+)?=\s*(?!(?:async\b|function\b|\([^)]*\)\s*(?::[^=]+)?=>|[\w$]+\s*=>))/gm)) {
    mod.consts[m[1]] = readExpr(src, m.index + m[0].length);
  }
  // 类
  for (const m of src.matchAll(/class\s+([A-Za-z_$][\w$]*)(?:\s+extends\s+([A-Za-z_$][\w$]*))?[^{]*\{/g)) {
    const open = m.index + m[0].length - 1;
    const close = findClose(src, open);
    const body = src.slice(open + 1, close);
    mod.classes[m[1]] = { ext: m[2] || null, methods: parseMethods(body) };
  }
  // 函数声明 / 箭头函数常量
  for (const m of src.matchAll(/(?:^|[\s;])(export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*(?:<[^(]*?>)?\s*\(/g)) {
    const pOpen = m.index + m[0].length - 1;
    const fn = fnAt(src, pOpen);
    if (fn && !mod.fns[m[2]]) mod.fns[m[2]] = fn;
  }
  for (const m of src.matchAll(/(?:^|[\s;])(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=\s*(?:async\s+)?(?:function\s*\w*\s*)?(\(|[A-Za-z_$][\w$]*\s*=>)/g)) {
    const at = m.index + m[0].length - m[2].length;
    let fn;
    if (m[2] === '(') fn = fnAt(src, at);
    else { const arrow = src.indexOf('=>', at); fn = bodyAfter(src, arrow + 2, [m[2].replace(/\s*=>$/, '').trim()]); }
    if (fn && !mod.fns[m[1]]) mod.fns[m[1]] = fn;
  }
  // 导出
  let d = src.match(/export\s+default\s+new\s+([A-Za-z_$][\w$]*)\s*\(([\s\S]*?)\)\s*;?\s*$/m);
  if (d) mod.defaultExport = { kind: 'instance', cls: d[1], baseExpr: d[2] };
  else if ((d = src.match(/export\s+default\s+([A-Za-z_$][\w$]*)\s*;?\s*$/m))) mod.defaultExport = { kind: 'ref', name: d[1] };
  else if ((d = src.match(/(?:export\s+default|module\.exports\s*=)\s*\{/))) {
    const open = d.index + d[0].length - 1;
    mod.defaultExport = { kind: 'object', methods: parseMethods(src.slice(open + 1, findClose(src, open))) };
  }
  for (const m of src.matchAll(/export\s+const\s+([A-Za-z_$][\w$]*)\s*=\s*new\s+([A-Za-z_$][\w$]*)\s*\(([\s\S]*?)\)\s*;?\s*$/gm)) {
    mod.named[m[1]] = { kind: 'instance', cls: m[2], baseExpr: m[3] };
  }
  for (const m of src.matchAll(/export\s*\{([^}]*)\}(?!\s*from)/g)) {
    for (const part of m[1].split(',')) {
      const [a, b] = part.trim().split(/\s+as\s+/);
      if (a) mod.named[(b || a).trim()] = { kind: 'ref', name: a.trim() };
    }
  }
  return mod;
}
function fnAt(src, pOpen) {
  const pClose = findClose(src, pOpen);
  const params = parseParams(src.slice(pOpen + 1, pClose));
  let i = pClose + 1;
  const rest = src.slice(i, i + 300);
  const arrow = rest.match(/^\s*(?::\s*[^={]+?)?\s*=>\s*/);
  if (arrow) return bodyAfter(src, i + arrow[0].length, params);
  const brace = rest.match(/^\s*(?::\s*[^{]+?)?\s*\{/);
  if (!brace) return null;
  const open = i + brace[0].length - 1;
  return { params, body: src.slice(open + 1, findClose(src, open)) };
}
function bodyAfter(src, i, params) {
  while (/\s/.test(src[i] || '')) i++;
  if (src[i] === '{') return { params, body: src.slice(i + 1, findClose(src, i)) };
  return { params, body: readExpr(src, i) };
}
function parseMethods(body) {
  const methods = {};
  let i = 0;
  while (i < body.length) {
    while (i < body.length && /[\s,;]/.test(body[i])) i++;
    if (i >= body.length) break;
    const rest = body.slice(i, i + 400);
    let m = rest.match(/^(?:(?:public|private|protected|static|readonly|get|set)\s+)*(?:async\s+)?\*?\s*([A-Za-z_$][\w$]*)\s*(?:<[^(]*?>)?\s*\(/);
    if (m) {
      const pOpen = i + m[0].length - 1;
      const pClose = findClose(body, pOpen);
      const after = body.slice(pClose + 1, pClose + 300).match(/^\s*(?::\s*[^{]+?)?\s*\{/);
      if (after) {
        const open = pClose + 1 + after[0].length - 1;
        const close = findClose(body, open);
        methods[m[1]] = { params: parseParams(body.slice(pOpen + 1, pClose)), body: body.slice(open + 1, close) };
        i = close + 1; continue;
      }
    }
    m = rest.match(/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*(?::|=)\s*(?:async\s+)?(?:function\s*\w*\s*)?(\(|[A-Za-z_$][\w$]*\s*=>)/);
    if (m && m[2]) {
      const name = m[1].replace(/['"]/g, '');
      const at = i + m[0].length - m[2].length;
      let fn;
      if (m[2] === '(') fn = fnAt(body, at);
      else fn = bodyAfter(body, body.indexOf('=>', at) + 2, [m[2].replace(/\s*=>$/, '').trim()]);
      if (fn) {
        methods[name] = fn;
        const end = body.indexOf(fn.body, at);
        i = end >= 0 ? end + fn.body.length + 1 : i + m[0].length;
        continue;
      }
    }
    // 其它成员：跳到下一个顶层 ; 或 ,
    const e = readExpr(body, i);
    i += Math.max(1, body.slice(i).indexOf(e) + e.length);
    if (body[i] === ';' || body[i] === ',') i++;
  }
  return methods;
}

let BASE_SERVICE = null;
function baseServiceMethods() {
  if (!BASE_SERVICE) {
    const mod = parseOldModule(path.join(TARO_BASE, 'services/request-base.ts'));
    BASE_SERVICE = Object.values(mod.classes)[0]?.methods || {};
  }
  return BASE_SERVICE;
}
function classMethod(mod, clsName, name, seen = 0) {
  const cls = mod.classes[clsName];
  if (!cls || seen > 5) return null;
  if (cls.methods[name]) return { fn: cls.methods[name], cls: clsName };
  if (cls.ext && /^Servi[cv]eBase$/.test(cls.ext)) { const b = baseServiceMethods()[name]; return b ? { fn: b, cls: 'ServiceBase' } : null; }
  if (cls.ext && mod.classes[cls.ext]) return classMethod(mod, cls.ext, name, seen + 1);
  return null;
}
function modEnv(mod) {
  // taro-base/config/api 常量 + 模块级常量 + require 进来的原生 config（vinci.js 等，真实求值）
  const consts = { ...OLD_CONSTS };
  for (const imp of mod.imports) {
    if (!imp.file || !/[/\\]config[/\\][^/\\]+\.js$/.test(imp.file)) continue;
    const v = evalOldConfig(imp.file);
    for (const b of imp.bindings) consts[b.local] = b.exportName === 'default' || b.ns ? v : v && v[b.exportName];
  }
  return { consts, localDefs: { ...mod.consts } };
}
const oldConfigCache = new Map();
function evalOldConfig(file) {
  if (oldConfigCache.has(file)) return oldConfigCache.get(file);
  const module = { exports: {} };
  try {
    const fn = vm.runInNewContext(`(function (exports, require, module) {${rd(file)}\n})`, { console: { log() {} } }, { filename: file, timeout: 500 });
    fn(module.exports, () => ({}), module);
  } catch { /* 忽略 */ }
  oldConfigCache.set(file, module.exports);
  return module.exports;
}
/** 解析一个可调用目标 → [{method, url}]，args 为调用点实参（字面量才代入） */
function resolveOldFn(mod, fn, thisUrl, args, depth, via, owner) {
  if (!fn || depth > 4) return [];
  const env = { ...modEnv(mod), params: fn.params, thisUrl };
  const subst = (s) => s.replace(/\{\{p:([^}]+)\}\}/g, (_, name) => {
    const i = fn.params.indexOf(name);
    const v = i >= 0 ? literal(args[i]) : null;
    return v != null ? v : '{}';
  });
  const out = [];
  for (const r of extractRequests(fn.body, env, via)) {
    if (r.unresolved) { out.push({ unresolved: true, snippet: r.snippet, via }); continue; }
    out.push({ method: subst(String(r.method)), url: subst(r.url), via });
  }
  // this.xxx(...) / 模块内函数调用
  for (const m of fn.body.matchAll(/(?<![\w$.])(this\s*\.\s*)?([A-Za-z_$][\w$]*)\s*\(/g)) {
    const name = m[2];
    if (name === 'request' || name === fn.name) continue;
    const open = m.index + m[0].length - 1;
    const cargs = splitTop(fn.body.slice(open + 1, findClose(fn.body, open)), ',').map((a) => {
      const t = a.trim(); const i = fn.params.indexOf(t);
      return i >= 0 && args[i] != null ? args[i] : t;
    });
    let target = null;
    if (m[1] && owner && owner.cls) target = classMethod(mod, owner.cls, name)?.fn;
    else if (!m[1] && mod.fns[name] && mod.fns[name] !== fn) target = mod.fns[name];
    if (target) out.push(...resolveOldFn(mod, { ...target, name }, thisUrl, cargs, depth + 1, via, owner));
  }
  // 该模块 import 进来的服务 / 函数（如 redux action 里调 catalogs.getAll）
  if (!mod.file.includes(`${path.sep}services${path.sep}`)) {
    const r = bindingEndpoints(mod, fn.body, depth + 1, null);
    for (const e of r.eps) out.push({ method: e.method, url: e.url, via: `${via} → ${e.via}` });
    for (const u of r.unresolved) out.push({ unresolved: true, snippet: u.snippet, via: `${via} → ${u.via}` });
  }
  return out;
}
/** 文本里对 import 绑定的调用 → {eps:[{method,url,via,infra}], unresolved:[]}；depth 防环 */
function bindingEndpoints(mod, text, depth, fileForMsg) {
  const eps = []; const unresolved = [];
  if (depth > 4) return { eps, unresolved };
  for (const imp of mod.imports) {
    if (!imp.file || /\.(png|jpe?g|svg|gif|s?css|less)$/.test(imp.file)) continue;
    if (/services[/\\]request(-base)?\.ts$/.test(imp.file)) continue; // request() 本身由 extractRequests 静态求值
    const infra = /\/(utils|hooks)\//.test(imp.file) || /taro-base\/(utils|hooks)/.test(imp.spec);
    for (const b of imp.bindings) {
      const bind = { ...b, file: imp.file };
      const re = new RegExp(`(?<![\\w$.])${b.local.replace(/\$/g, '\\$')}((?:\\s*\\??\\.\\s*[A-Za-z_$][\\w$]*)*)\\s*(\\()?`, 'g');
      for (const m of text.matchAll(re)) {
        if (/^\s*(import|export)\b/.test(text.slice(text.lastIndexOf('\n', m.index) + 1, m.index))) continue;
        const chain = [...m[1].matchAll(/[A-Za-z_$][\w$]*/g)].map((x) => x[0]);
        if (!b.ns && b.exportName !== 'default' && chain.length && !m[2]) continue;
        if (!chain.length && !m[2]) continue;
        let args = [];
        if (m[2]) { const open = m.index + m[0].length - 1; args = splitTop(text.slice(open + 1, findClose(text, open)), ',').map((a) => a.trim()); }
        let res = null;
        for (const av of expandArgs(args, text, (v, raw) => (v != null ? `'${v}'` : raw))) {
          const r = resolveOldBinding(bind, [...chain], av, depth);
          if (r) res = (res || []).concat(r);
        }
        if (!res) {
          if (m[2] && chain.length === 1 && /taro-base\/services\//.test(imp.spec) && !/^(then|catch|map|filter|forEach|find|length)$/.test(chain[0])) {
            unresolved.push({ via: `${b.local}.${chain[0]}`, snippet: '服务里找不到该方法：' + snip(text.slice(m.index, m.index + 80)) });
          }
          continue;
        }
        for (const e of res) {
          if (e.unresolved) unresolved.push({ via: e.via, snippet: e.snippet });
          else eps.push({ ...e, infra: infra || !!e.infra });
        }
      }
    }
  }
  return { eps, unresolved };
}
/** 绑定上的成员调用：svc.method(args) 或 fn(args) */
function resolveOldBinding(b, chain, args, depth = 0) {
  const mod = parseOldModule(b.file);
  let exp = b.exportName === 'default' ? mod.defaultExport : (mod.named[b.exportName] || (mod.fns[b.exportName] ? { kind: 'fn', name: b.exportName } : null));
  if (b.ns) { // import * as X：X.fn
    const name = chain.shift();
    exp = mod.named[name] || (mod.fns[name] ? { kind: 'fn', name } : null);
  }
  if (!exp && mod.defaultExport && mod.defaultExport.kind === 'object' && mod.defaultExport.methods[b.exportName]) { // module.exports = { a(){} } 的解构
    const fn = mod.defaultExport.methods[b.exportName];
    return chain.length ? null : resolveOldFn(mod, { ...fn, name: b.exportName }, null, args, depth, `${path.basename(b.file).replace(/\.\w+$/, '')}.${b.exportName}`, null);
  }
  if (exp && exp.kind === 'ref') {
    const n = exp.name;
    if (mod.fns[n]) exp = { kind: 'fn', name: n };
    else if (mod.named[n] && mod.named[n] !== exp) exp = mod.named[n];
    else {
      const c = mod.src && mod.src.match(new RegExp(`(?:const|let|var)\\s+${n}\\s*=\\s*new\\s+([A-Za-z_$][\\w$]*)\\s*\\(([^)]*)\\)`));
      if (c) exp = { kind: 'instance', cls: c[1], baseExpr: c[2] };
    }
  }
  if (!exp) return null;
  const via = `${path.basename(b.file).replace(/\.\w+$/, '')}.${[b.exportName === 'default' || b.ns ? '' : b.exportName, ...chain].filter(Boolean).join('.')}`;
  if (exp.kind === 'instance') {
    const name = chain[0];
    if (!name) return null;
    const hit = classMethod(mod, exp.cls, name);
    if (!hit) return null;
    const baseUrl = evalStr(exp.baseExpr, modEnv(mod));
    return resolveOldFn(mod, { ...hit.fn, name }, baseUrl, args, depth, via, { cls: exp.cls });
  }
  if (exp.kind === 'fn') {
    if (chain.length) return null;
    return resolveOldFn(mod, { ...mod.fns[exp.name], name: exp.name }, null, args, depth, via, null);
  }
  if (exp.kind === 'object') {
    const name = chain[0];
    const fn = name && exp.methods[name];
    return fn ? resolveOldFn(mod, { ...fn, name }, null, args, depth, via, null) : null;
  }
  return null;
}
function parseImports(src, file) {
  const out = [];
  for (const m of src.matchAll(/(?:^|[\s;])(import|export)\s+([\w$*{}\s,]+?)\s+from\s+['"]([^'"]+)['"]/g)) {
    const resolved = resolveOld(m[3], file);
    const clause = m[2].trim();
    const entry = { spec: m[3], file: resolved, reexport: m[1] === 'export', bindings: [] };
    if (m[1] === 'import') {
      const ns = clause.match(/\*\s+as\s+([\w$]+)/);
      if (ns) entry.bindings.push({ local: ns[1], exportName: '*', ns: true });
      const def = clause.match(/^([\w$]+)\s*(?:,|$)/);
      if (def) entry.bindings.push({ local: def[1], exportName: 'default' });
      const named = clause.match(/\{([^}]*)\}/);
      if (named) for (const part of named[1].split(',')) {
        const [a, b] = part.trim().split(/\s+as\s+/);
        if (a) entry.bindings.push({ local: (b || a).trim(), exportName: a.trim() });
      }
    }
    out.push(entry);
  }
  for (const m of src.matchAll(/(?:^|[\s;])import\s+['"]([^'"]+)['"]/g)) out.push({ spec: m[1], file: resolveOld(m[1], file), bindings: [] });
  // CommonJS（原生页）：const x = require('…') / const { a, b: c } = require('…')
  for (const m of src.matchAll(/(?:const|let|var)\s+(\{[^}]*\}|[A-Za-z_$][\w$]*)\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const entry = { spec: m[2], file: resolveOld(m[2], file), bindings: [] };
    if (m[1].startsWith('{')) {
      for (const part of m[1].slice(1, -1).split(',')) {
        const [a, b] = part.trim().split(/\s*:\s*/);
        if (a) entry.bindings.push({ local: (b || a).trim(), exportName: a.trim() });
      }
    } else entry.bindings.push({ local: m[1], exportName: 'default' });
    out.push(entry);
  }
  return out;
}

// ════════════════════════════════════════════════════════════════════════════
// 四 · 新版（原生）：vm 沙箱加载模块 + 探测执行
// ════════════════════════════════════════════════════════════════════════════
const ANY = (() => {
  const handler = {
    get(t, p) {
      if (p === 'then') return undefined;
      if (p === Symbol.toPrimitive) return (hint) => (hint === 'number' ? 0 : '{}');
      if (p === Symbol.iterator) return function* empty() {};
      if (typeof p === 'symbol') return undefined;
      if (p === 'toString' || p === 'toJSON') return () => '{}';
      if (p === 'valueOf') return () => 0;
      if (p === 'length' || p === 'code' || p === 'total') return 0;
      return ANY_PROXY;
    },
    apply() { return ANY_PROXY; },
    construct() { return ANY_PROXY; },
    set() { return true; },
    has() { return false; },
    ownKeys() { return []; },
    getOwnPropertyDescriptor() { return undefined; },
    deleteProperty() { return true; },
    defineProperty() { return true; },
  };
  // eslint-disable-next-line no-var
  var ANY_PROXY = new Proxy(() => {}, handler);
  return ANY_PROXY;
})();
const als = new AsyncLocalStorage();
function recordRequest(params, kind) {
  const store = als.getStore();
  if (!store) return;
  const p = params && typeof params === 'object' ? params : {};
  let url = p.url; let method = p.method || 'GET';
  try { url = typeof url === 'string' ? url : String(url); } catch { url = null; }
  try { method = String(method); } catch { method = '?'; }
  const stack = (new Error().stack || '').split('\n').slice(2);
  const frame = stack.find((l) => l.includes(MP) && !l.includes(path.join(MP, 'utils/request.js')));
  const origin = frame ? (frame.match(/\(?(\/[^():]+):\d+:\d+\)?/) || [])[1] : null;
  store.push({ url, method, kind, origin: origin ? path.relative(MP, origin) : null });
}
const WX = new Proxy({}, {
  get(t, p) {
    if (p === 'request') return (o) => { recordRequest(o, 'wx.request'); return ANY; };
    if (p === 'getStorageSync') return () => '';
    if (p === 'getSystemInfoSync' || p === 'getAccountInfoSync' || p === 'getLaunchOptionsSync') return () => ({});
    if (typeof p === 'symbol') return undefined;
    return () => ANY;
  },
});
const LOGIN_STUB = new Proxy({
  ensureLogin: async () => {}, login: async () => {}, relogin: async () => {},
  getSellerIdSync: () => '{sellerId}', getSession: () => ({}),
}, { get: (t, p) => (p in t ? t[p] : typeof p === 'symbol' ? undefined : () => ANY) });

const sandbox = vm.createContext({
  wx: WX, console: { log() {}, warn() {}, error() {}, info() {}, debug() {} },
  getApp: () => ANY, getCurrentPages: () => [], Page: () => {}, Component: () => {}, Behavior: (d) => d, App: () => {},
  setTimeout: (f, ms) => (ms > 1000 ? 0 : setTimeout(f, ms)), clearTimeout, setInterval: () => 0, clearInterval: () => {},
  __probeRequest: (params) => { recordRequest(params, 'request'); return Promise.resolve(ANY); },
});
const newModCache = new Map();
function resolveNew(spec, fromFile) {
  const base = spec.startsWith('/') ? path.join(MP, spec) : path.resolve(path.dirname(fromFile), spec);
  for (const ext of ['', '.js', '/index.js']) if (exists(base + ext)) return base + ext;
  return null;
}
function loadNew(file) {
  if (newModCache.has(file)) return newModCache.get(file);
  const module = { exports: {} };
  newModCache.set(file, module);
  if (file === path.join(MP, 'utils/login.js')) { module.exports = LOGIN_STUB; return module; }
  let src = rd(file);
  if (file === path.join(MP, 'utils/request.js')) src += '\n;request = __probeRequest; module.exports.request = __probeRequest;';
  const req = (spec) => {
    const f = resolveNew(spec, file);
    if (!f) return ANY;
    return loadNew(f).exports;
  };
  try {
    const fn = vm.runInContext(`(function (exports, require, module, __filename, __dirname) {${src}\n})`, sandbox, { filename: file });
    fn(module.exports, req, module, file, path.dirname(file));
  } catch (e) { module.loadError = String(e && e.message); }
  return module;
}
/** 被调用的辅助函数里拼出的路由：函数源码里的路由字面量 + 它引用到的模块级常量里的路由（如 FORM_PAGE[...]） */
const modTopConsts = new Map();
function fnRoutes(file, fn) {
  if (!file.startsWith(MP) || /^(services|utils)\//.test(path.relative(MP, file))) return [];
  let src = '';
  try { src = Function.prototype.toString.call(fn); } catch { return []; }
  if (!modTopConsts.has(file)) {
    const s = stripComments(rd(file)); const m = {};
    for (const x of s.matchAll(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*/gm)) m[x[1]] = readExpr(s, x.index + x[0].length);
    modTopConsts.set(file, m);
  }
  const consts = modTopConsts.get(file);
  const out = new Set(routesIn(src, NEW_ROUTES));
  for (const id of new Set(src.match(/[A-Za-z_$][\w$]*/g) || [])) if (consts[id]) routesIn(consts[id], NEW_ROUTES).forEach((r) => out.add(r));
  return out;
}
const probeCache = new Map();
const NO_PROBE = new Set(['utils/request.js', 'utils/nav.js', 'utils/util.js', 'utils/wx.js', 'utils/upload.js']);
/** 沿属性链取值：返回 {kind:'fn', fn, self, chainUsed} | {kind:'value', value} | null */
function walkChain(root, chain) {
  let v = root; let self = null;
  for (let i = 0; i < chain.length; i++) {
    if (v == null || (typeof v !== 'object' && typeof v !== 'function')) return null;
    if (v === ANY) return null;
    self = v;
    try { v = v[chain[i]]; } catch { return null; }
    if (typeof v === 'function' && v !== ANY) return { kind: 'fn', fn: v, self, used: chain.slice(0, i + 1) };
  }
  if (typeof v === 'function' && v !== ANY) return { kind: 'fn', fn: v, self, used: chain };
  return { kind: 'value', value: v, used: chain };
}
/** 模块里的分派表（const KIND = { poi: {...}, pob: {...} }）的键：实参非字面量时逐个代入再探测一遍 */
const dispatchKeysCache = new Map();
function dispatchKeys(file) {
  if (dispatchKeysCache.has(file)) return dispatchKeysCache.get(file);
  const keys = new Set();
  const src = rd(file);
  for (const m of src.matchAll(/^const ([A-Za-z_]\w*) = \{\n([\s\S]*?)\n\};?$/gm)) {
    const ks = [...m[2].matchAll(/^ {2}['"]?([A-Za-z_]\w*)['"]?\s*:\s*\{/gm)].map((x) => x[1]);
    if (ks.length >= 2 && ks.length <= 12) ks.forEach((k) => keys.add(k));
  }
  dispatchKeysCache.set(file, [...keys]);
  return [...keys];
}
async function probeOnce(fnObj, self, argv) {
  const store = [];
  await als.run(store, async () => {
    let timer;
    const call = (async () => { try { await fnObj.apply(self, argv); } catch { /* 探测失败忽略 */ } })();
    await Promise.race([call, new Promise((r) => { timer = setTimeout(r, 40); })]);
    clearTimeout(timer);
  });
  return store;
}
async function probe(file, chain, fnObj, self, args) {
  const key = `${file}#${chain.join('.')}#${JSON.stringify(args)}`;
  if (probeCache.has(key)) return probeCache.get(key);
  const n = Math.max(fnObj.length || 0, args.length, 3);
  const argv = Array.from({ length: n }, (_, i) => (args[i] != null ? args[i] : ANY));
  const store = await probeOnce(fnObj, self, argv);
  const keys = dispatchKeys(file);
  for (const pos of [0, 1]) {
    if (!keys.length || args[pos] != null || pos >= n) continue;
    for (const k of keys) {
      const v = argv.slice(); v[pos] = k;
      for (const r of await probeOnce(fnObj, self, v)) {
        if (typeof r.url === 'string' && r.url.split(/[/?]/).includes(k)) continue; // 实参被拼进路径 = 不是分派键
        store.push({ ...r, variant: `${pos}=${k}` });
      }
    }
  }
  probeCache.set(key, store);
  return store;
}

// ════════════════════════════════════════════════════════════════════════════
// 五 · 页面清单、路由、操作文案
// ════════════════════════════════════════════════════════════════════════════
function oldPages() {
  const s = rd(path.join(OLD_SRC, 'app.config.ts')).replace('export default', 'module.exports=');
  const m = { exports: {} };
  new Function('module', s)(m);
  const c = m.exports;
  const list = c.pages.map((p) => ({ route: p, root: path.dirname(p) }));
  for (const sp of c.subpackages) for (const p of sp.pages) list.push({ route: `${sp.root}/${p}`, root: sp.root });
  return list;
}
const OLD_TABS = [
  { route: '[tab] pages/index', entry: 'pages/index/index', node: '首页 Tab', newRoute: 'components/tab-home' },
  { route: '[tab] pages/space', entry: 'pages/space/index', node: '互联 Tab', newRoute: 'components/tab-connect' },
  { route: '[tab] pages/customer/customer-list', entry: 'pages/customer/customer-list/index', node: '客户 Tab', newRoute: 'components/tab-customer' },
  { route: '[tab] pages/data', entry: 'pages/data/index', node: '数据 Tab', newRoute: 'components/tab-data' },
  { route: '[tab] pages/tool', entry: 'pages/tool/index', node: '管理 Tab', newRoute: 'components/tab-manage' },
];
const NODE_BY_FRAG = {
  '00-app': '应用壳', '01-enterprise': '管理 › 企业管理', '02-safety': '管理 › 安全中心', '03-tag': '管理 › 标签中心', '04-business': '管理 › 商务中心',
  '05-stream': '管理 › 上下游', '06-task': '管理 › 任务', '07-poi': '管理 › 铺位', '08-shop': '管理 › 门店', '09-ip': '管理 › 门店号',
  '10-equipment': '管理 › 设备', '11-product': '管理 › 商品', '12-trade': '管理 › 交易', '13-customer': '管理 › 客户', '14-material': '管理 › 素材',
  '15-coupon': '管理 › 卡券', '16-relay': '管理 › 接龙', '20-tab-connect': '互联 Tab', '30-tab-customer': '客户 Tab', '60-common': '公共选择页与组件',
};
const NODE_ORDER = ['应用壳', '首页 Tab', '互联 Tab', '客户 Tab', '数据 Tab', '管理 Tab', '管理 › 企业管理', '管理 › 安全中心', '管理 › 标签中心', '管理 › 商务中心',
  '管理 › 上下游', '管理 › 任务', '管理 › 铺位', '管理 › 门店', '管理 › 门店号', '管理 › 设备', '管理 › 商品', '管理 › 交易', '管理 › 客户', '管理 › 素材',
  '管理 › 卡券', '管理 › 接龙', '公共选择页与组件', '无节点'];
function newPages() {
  const app = JSON.parse(rd(path.join(MP, 'app.json')));
  const nodeOfRoot = {};
  for (const f of fs.readdirSync(path.join(ROOT, 'tools/app-pages')).filter((x) => x.endsWith('.json'))) {
    const frag = JSON.parse(rd(path.join(ROOT, 'tools/app-pages', f)));
    for (const sp of frag.subpackages || []) nodeOfRoot[sp.root] = NODE_BY_FRAG[f.replace('.json', '')] || '无节点';
  }
  const list = app.pages.map((p) => ({ route: p, node: /pages\/(me|guide)\//.test(p) ? '首页 Tab' : '应用壳' }));
  for (const sp of app.subpackages || []) for (const p of sp.pages) list.push({ route: `${sp.root}/${p}`, node: nodeOfRoot[sp.root] || '无节点' });
  for (const t of OLD_TABS) list.push({ route: t.newRoute, node: t.node, base: path.join(MP, t.newRoute, 'index') });
  for (const x of list) if (!x.base) x.base = path.join(MP, x.route);
  return list;
}
const ROUTE_RE = /(?:^|[^\w.-])\/?((?:pages|subpages|compon|native|star-maps|subpacket|main|components)\/[\w\-./]+)/g;
function routesIn(text, routeSet) {
  const out = new Set();
  for (const m of String(text).matchAll(ROUTE_RE)) {
    let r = m[1].replace(/[./]+$/, '');
    if (routeSet.has(r)) out.add(r);
    else if (routeSet.has(r + '/index')) out.add(r + '/index');
  }
  return out;
}
/** 文件里所有字符串 / 模板字面量（模板按 env 求值） */
function stringLits(src, env) {
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'") { const j = skipString(src, i); if (j > i + 1) out.push(src.slice(i + 1, j - 1)); i = j - 1; continue; }
    if (c === '`') { const j = skipTemplate(src, i); out.push(evalTemplate(src.slice(i, j), env) || ''); i = j - 1; }
  }
  return out;
}
const CJK = /[\u4e00-\u9fa5A-Za-z]/;
function cleanLabel(t) {
  const x = t.replace(/\{\{[^}]*\}\}/g, '').replace(/\{[^{}]*\}/g, '').replace(/&nbsp;|\s+/g, ' ').trim();
  return x && x.length <= 14 && CJK.test(x) && !/[<>=;]/.test(x) ? x : null;
}
/** 带点击处理的元素里的文字（JSX onClick / WXML bindtap catchtap） */
function labelsIn(src, attrRe) {
  const out = new Set();
  for (const m of src.matchAll(/<([A-Za-z][\w.-]*)\b/g)) {
    // 读到标签结束 >（跳过 {...} 与引号）
    let i = m.index + m[0].length; let attrs = '';
    while (i < src.length && src[i] !== '>') {
      const c = src[i];
      if (c === '{') { const e = findClose(src, i); attrs += src.slice(i, e + 1); i = e + 1; continue; }
      if (c === '"' || c === "'") { const e = src.indexOf(c, i + 1); attrs += src.slice(i, e + 1); i = e < 0 ? src.length : e + 1; continue; }
      attrs += c; i++;
    }
    if (!attrRe.test(attrs) || attrs.endsWith('/')) continue;
    const tail = src.slice(i + 1, i + 400);
    const closeAt = tail.indexOf(`</${m[1]}`);
    const inner = closeAt >= 0 ? tail.slice(0, closeAt) : tail.slice(0, 120);
    for (const t of inner.replace(/<[^>]*>/g, '\n').split('\n')) { const l = cleanLabel(t); if (l) { out.add(l); break; } }
  }
  for (const m of src.matchAll(/itemList\s*:\s*\[/g)) {
    const open = m.index + m[0].length - 1;
    for (const a of splitTop(src.slice(open + 1, findClose(src, open)), ',')) { const l = literal(a); if (l && cleanLabel(l)) out.add(cleanLabel(l)); }
  }
  return out;
}

// ════════════════════════════════════════════════════════════════════════════
// 六 · 页面扫描
// ════════════════════════════════════════════════════════════════════════════
let OLD_ROUTES; let NEW_ROUTES; let OLD_PAGE_DIRS;
function oldOwnerDir(file) {
  let best = null;
  for (const d of OLD_PAGE_DIRS) if (file.startsWith(d + path.sep) && (!best || d.length > best.length)) best = d;
  return best;
}
function scanOldPage(page) {
  const entryBase = path.join(OLD_SRC, page.entry || page.route);
  const entry = ['.tsx', '.ts', '.jsx', '.js'].map((x) => entryBase + x).find(exists);
  const res = { endpoints: [], unresolved: [], nav: new Set(), labels: new Set(), files: [] };
  if (!entry) { res.error = '入口文件不存在'; return res; }
  const pageDir = path.dirname(entry);
  const pkgRoot = path.join(OLD_SRC, page.root || path.dirname(page.entry || page.route));
  const seen = new Set();
  const walk = (file, depth) => {
    if (seen.has(file)) return;
    seen.add(file);
    res.files.push(rel(file));
    const mod = parseOldModule(file);
    const src = mod.src || '';
    const env = modEnv(mod);
    // 绑定调用
    const be = bindingEndpoints(mod, src, 0, file);
    for (const u of be.unresolved) res.unresolved.push({ ...u, file: rel(file) });
    for (const e of be.eps) {
      const ep = mkEndpoint(e.method, e.url, { via: e.via, file: rel(file), infra: e.infra });
      if (ep.unresolved) res.unresolved.push({ via: e.via, snippet: `${e.method} ${e.url}`, file: rel(file) }); else res.endpoints.push(ep);
    }
    // 页面内直接 request / wx.request
    for (const r of extractRequests(src, env, rel(file))) {
      if (r.unresolved) res.unresolved.push({ via: 'request', snippet: r.snippet, file: rel(file) });
      else {
        const e = mkEndpoint(r.method, r.url, { via: 'request', file: rel(file) });
        if (e.unresolved) res.unresolved.push({ via: 'request', snippet: e.snippet, file: rel(file) }); else res.endpoints.push(e);
      }
    }
    for (const s of stringLits(src, env)) for (const r of routesIn(s, OLD_ROUTES)) res.nav.add(r);
    if (/\.(tsx|jsx)$/.test(file)) for (const l of labelsIn(src, /\bonClick\s*=/)) res.labels.add(l);
    const wxml = file.replace(/\.js$/, '.wxml');
    if (file.endsWith('.js') && exists(wxml)) {
      const w = rd(wxml);
      for (const r of routesIn(w, OLD_ROUTES)) res.nav.add(r);
      for (const l of labelsIn(w, /\b(?:bind|catch):?tap\s*=/)) res.labels.add(l);
    }
    if (depth >= 3) return;
    const srcNoImports = src.replace(/^\s*import\s[\s\S]*?from\s*['"][^'"]+['"];?/gm, '');
    for (const imp of mod.imports) {
      const f = imp.file;
      if (!f || !/\.(tsx?|jsx?)$/.test(f)) continue;
      if (/[/\\](services|apis?|store|utils|config|constants|lib|libs)[/\\]/.test(path.relative(OLD_SRC, f))) continue; // 函数模块只经绑定调用计入
      // 只跟随真正用到的导入（导入了却没渲染 / 调用的组件不算）
      if (!imp.reexport && !imp.bindings.some((b) => new RegExp(`(?<![\\w$.])${b.local.replace(/\$/g, '\\$')}\\b`).test(srcNoImports))) continue;
      let ok = false;
      if (f.startsWith(OLD_SRC + path.sep)) {
        const owner = oldOwnerDir(f);
        ok = (owner === pageDir) || (!owner && f.startsWith(pkgRoot + path.sep) && pkgRoot !== OLD_SRC);
      } else if (f.startsWith(path.join(TARO_BASE, 'pages') + path.sep)) ok = true;
      if (ok) walk(f, depth + 1);
    }
  };
  walk(entry, 0);
  res.nav.delete(page.route);
  return res;
}

function isDataValue(v, d = 0) {
  if (v == null || v === ANY || d > 4) return false;
  if (typeof v === 'function') return false;
  if (typeof v !== 'object') return d > 0;
  const vals = Array.isArray(v) ? v : Object.values(v);
  return vals.length > 0 && vals.every((x) => x == null || typeof x !== 'function' && (typeof x !== 'object' || isDataValue(x, d + 1)));
}
function deepStrings(v, out = [], d = 0) {
  if (d > 5 || v == null) return out;
  if (typeof v === 'string') out.push(v);
  else if (typeof v === 'object') for (const x of Array.isArray(v) ? v : Object.values(v)) deepStrings(x, out, d + 1);
  return out;
}
async function scanNewUnit(base, depth = 0, seen = new Set()) {
  const res = { endpoints: [], unresolved: [], nav: new Set(), labels: new Set(), text: new Set(), files: [] };
  if (seen.has(base)) return res;
  seen.add(base);
  const js = base + '.js';
  if (exists(js)) {
    res.files.push(rel(js));
    const src = stripComments(rd(js));
    const env = { consts: {}, localDefs: {} };
    const bindings = [];
    for (const m of src.matchAll(/(?:const|let|var)\s+(\{[^}]*\}|[A-Za-z_$][\w$]*)\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)((?:\.[A-Za-z_$][\w$]*)*)/g)) {
      const f = resolveNew(m[2], js);
      if (!f) continue;
      const exp = loadNew(f).exports;
      const sub = [...m[3].matchAll(/[A-Za-z_$][\w$]*/g)].map((x) => x[0]);
      let root = exp; for (const p of sub) root = root ? root[p] : undefined;
      if (m[1].startsWith('{')) {
        for (const part of m[1].slice(1, -1).split(',')) {
          const [a, b] = part.trim().split(/\s*:\s*/);
          if (!a) continue;
          const local = (b || a).trim();
          bindings.push({ local, file: f, value: root ? root[a.trim()] : undefined, self: root, prefix: [...sub, a.trim()] });
        }
      } else bindings.push({ local: m[1], file: f, value: root, self: null, prefix: sub });
    }
    for (const b of bindings) env.consts[b.local] = b.value;
    for (const m of src.matchAll(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?!require)/gm)) env.localDefs[m[1]] = readExpr(src, m.index + m[0].length);
    const relF = (f) => path.relative(MP, f);
    for (const b of bindings) {
      // 纯数据模块（菜单表、路由表数组等，不含函数）：被引用即收其中全部路由
      if (isDataValue(b.value) && new RegExp(`(?<![\\w$.])${b.local.replace(/\$/g, '\\$')}\\b`).test(src.replace(/require\([^)]*\)/g, ''))) {
        for (const str of deepStrings(b.value)) for (const r of routesIn(str, NEW_ROUTES)) res.nav.add(r);
      }
      const isReqMod = relF(b.file) === 'utils/request.js';
      const re = new RegExp(`(?<![\\w$.])${b.local.replace(/\$/g, '\\$')}((?:\\s*\\??\\.\\s*[A-Za-z_$][\\w$]*)*)\\s*(\\()?`, 'g');
      for (const m of src.matchAll(re)) {
        if (/require\(\s*$/.test(src.slice(Math.max(0, m.index - 30), m.index))) continue;
        if (/(?:const|let|var)\s*\{[^}]*$/.test(src.slice(Math.max(0, m.index - 200), m.index)) && /^\s*[,}:]/.test(src.slice(m.index + b.local.length))) continue;
        const chain = [...m[1].matchAll(/[A-Za-z_$][\w$]*/g)].map((x) => x[0]);
        const w = typeof b.value === 'function' && b.value !== ANY && !chain.length
          ? { kind: 'fn', fn: b.value, self: b.self, used: [] }
          : walkChain(b.value, chain);
        if (!w) continue;
        if (w.kind === 'value') {
          if (typeof w.value === 'string') for (const r of routesIn(w.value, NEW_ROUTES)) res.nav.add(r);
          continue;
        }
        for (const r of fnRoutes(b.file, w.fn)) res.nav.add(r);
        if (isReqMod) continue; // 直接 request(...) 走静态求值
        if (NO_PROBE.has(relF(b.file))) continue;
        let args = [];
        const called = m[2] && w.used.length === chain.length;
        if (called) {
          const open = m.index + m[0].length - 1;
          args = splitTop(src.slice(open + 1, findClose(src, open)), ',').map((a) => a.trim());
        }
        let recs = [];
        for (const av of expandArgs(args, src, (v) => (v != null ? v : null))) recs = recs.concat(await probe(b.file, [...b.prefix, ...w.used], w.fn, w.self, av));
        const via = `${path.basename(b.file, '.js')}.${[...b.prefix, ...w.used].join('.')}`;
        for (const r of recs) {
          const infra = !!(r.origin && r.origin.startsWith('utils/'));
          const e = mkEndpoint(r.method, r.url, { via, file: rel(js), infra });
          if (e.unresolved) res.unresolved.push({ via, snippet: `${r.method} ${r.url}`, file: rel(js) }); else res.endpoints.push(e);
        }
      }
    }
    for (const r of extractRequests(src, env, rel(js))) {
      if (r.unresolved) { res.unresolved.push({ via: 'request', snippet: r.snippet, file: rel(js) }); continue; }
      const e = mkEndpoint(r.method, r.url, { via: 'request', file: rel(js) });
      if (e.unresolved) res.unresolved.push({ via: 'request', snippet: e.snippet, file: rel(js) }); else res.endpoints.push(e);
    }
    for (const s of stringLits(src, env)) {
      for (const r of routesIn(s, NEW_ROUTES)) res.nav.add(r);
      const l = cleanLabel(s); if (l) res.text.add(l);
    }
    for (const l of labelsIn(src, /\b(?:bind|catch):?tap\s*=/)) res.labels.add(l);
  }
  const wxml = base + '.wxml';
  if (exists(wxml)) {
    const w = rd(wxml).replace(/<!--[\s\S]*?-->/g, '');
    for (const r of routesIn(w, NEW_ROUTES)) res.nav.add(r);
    for (const l of labelsIn(w, /\b(?:bind|catch):?tap\s*=/)) res.labels.add(l);
    for (const t of w.split(/<[^>]*>/)) { const l = cleanLabel(t); if (l) res.text.add(l); }
    for (const m of w.matchAll(/\b(?:title|text|label|placeholder|confirm-text|name)="([^"{}]+)"/g)) { const l = cleanLabel(m[1]); if (l) res.text.add(l); }
  }
  const json = base + '.json';
  if (exists(json) && depth < 2) {
    let comps = {};
    try { comps = JSON.parse(rd(json)).usingComponents || {}; } catch { /* 忽略 */ }
    for (const p of Object.values(comps)) {
      if (typeof p !== 'string' || p.startsWith('plugin://')) continue;
      const cb = p.startsWith('/') ? path.join(MP, p) : path.resolve(path.dirname(base), p);
      const cbase = exists(cb + '.js') ? cb : exists(path.join(cb, 'index.js')) ? path.join(cb, 'index') : null;
      if (!cbase) continue;
      const sub = await scanNewUnit(cbase, depth + 1, seen);
      res.endpoints.push(...sub.endpoints); res.unresolved.push(...sub.unresolved);
      sub.nav.forEach((x) => res.nav.add(x)); sub.labels.forEach((x) => res.labels.add(x)); sub.text.forEach((x) => res.text.add(x)); res.files.push(...sub.files);
    }
  }
  return res;
}
/** 全部服务函数（探测执行）→ 接口 → 服务函数，用于标注「服务里有、页面没调」 */
async function serviceIndex() {
  const idx = new Map();
  const dir = path.join(MP, 'services');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const file = path.join(dir, f);
    const exp = loadNew(file).exports;
    const visit = async (obj, chain, d) => {
      if (!obj || typeof obj !== 'object' || d > 2) return;
      for (const k of Object.keys(obj)) {
        const v = obj[k];
        if (typeof v === 'function') {
          const recs = await probe(file, [...chain, k], v, obj, []);
          for (const r of recs) {
            const e = mkEndpoint(r.method, r.url, {});
            if (!e.unresolved) { if (!idx.has(e.key)) idx.set(e.key, new Set()); idx.get(e.key).add(`${f.replace('.js', '')}.${[...chain, k].join('.')}`); }
          }
        } else if (v && typeof v === 'object' && !Array.isArray(v)) await visit(v, [...chain, k], d + 1);
      }
    };
    await visit(exp, [], 0);
  }
  return idx;
}

// ════════════════════════════════════════════════════════════════════════════
// 七 · 映射：page-map-all + 各节点架构表 + 同路径 + manual
// ════════════════════════════════════════════════════════════════════════════
function parsePageMapAll() {
  const map = {};
  const f = path.join(DOCS, '99-appendix/page-map-all.md');
  if (!exists(f)) return map;
  for (const line of rd(f).split('\n')) {
    const m = line.match(/^\|\s*`([^`]+)`\s*\|([^|]*)\|([^|]*)\|([^|]*)\|/);
    if (!m) continue;
    const nodeText = m[3].trim();
    map[m[1]] = {
      title: m[2].trim(), nodeText,
      node: /^不重构/.test(nodeText) ? '无节点' : nodeText.split(' · ')[0].trim(),
      inScope: !/不重构|待定|规划|暂不做/.test(nodeText),
      reach: m[4].trim(),
    };
  }
  return map;
}
function mdTables(text) {
  const tables = []; let cur = null;
  for (const line of text.split('\n')) {
    if (/^\|/.test(line)) {
      const cells = line.replace(/^\||\|\s*$/g, '').split('|').map((c) => c.trim());
      if (!cur) { cur = { header: cells, rows: [] }; tables.push(cur); } else if (!/^[-:\s|]+$/.test(line.replace(/\|/g, ''))) cur.rows.push(cells);
    } else cur = null;
  }
  return tables;
}
function architectureDocs() {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('_') || e.name === 'dist' || e.name === 'dist-public') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (/-architecture\.md$/.test(e.name)) out.push(p);
    }
  };
  walk(DOCS);
  return out;
}
function buildMapping(oldList, newList, pageMap, manual) {
  const oldSet = new Set(oldList.map((p) => p.route));
  const newSet = new Set(newList.map((p) => p.route));
  const lowerNew = new Map(newList.map((p) => [p.route.toLowerCase(), p.route]));
  const lowerOld = new Map(oldList.map((p) => [p.route.toLowerCase(), p.route]));
  const fromDocs = {}; // old → {routes:Set, src}
  const add = (o, n, src) => { if (!fromDocs[o]) fromDocs[o] = { routes: new Set(), src: new Set() }; fromDocs[o].routes.add(n); fromDocs[o].src.add(src); };
  /** 文档里的路由记号 → 路由：全路径 / 省略 index / 后缀匹配（原生页 dir/name/name）；多候选时按 prefer（路径前缀或 'node:节点'）收窄，仍多个则放弃 */
  const resolveTok = (tok, routes, lowerMap, prefer = []) => {
    const t = tok.replace(/^\//, '').split(/[?（(\s*]/)[0].replace(/\/$/, '');
    if (!t || !/^[A-Za-z][\w\-/]*$/.test(t)) return null;
    const direct = [t, `${t}/index`].map((x) => (routes.has(x) ? x : lowerMap.get(x.toLowerCase()))).find(Boolean);
    if (direct) return direct;
    const last = t.split('/').pop();
    const lt = t.toLowerCase();
    let cands = [...routes].filter((r) => { const lr = r.toLowerCase(); return lr.endsWith('/' + lt) || lr.endsWith(`/${lt}/index`) || lr.endsWith(`/${lt}/${last.toLowerCase()}`); });
    for (const p of prefer) {
      const c = cands.filter((r) => (p.startsWith('node:') ? pageMap[r] && pageMap[r].node === p.slice(5) && pageMap[r].inScope : r.startsWith(p)));
      if (c.length) { cands = c; break; }
    }
    return cands.length === 1 ? cands[0] : null;
  };
  const sameName = (n, set, lower) => [n, `${n}/index`, n.replace(/\/index$/, '')].map((x) => (set.has(x) ? x : lower.get(x.toLowerCase()))).find(Boolean);
  const DOC_NODE = { '00-app': '应用壳', '10-tab-home': '首页 Tab', '20-tab-connect': '互联 Tab', '30-tab-customer': '客户 Tab', '40-tab-data': '数据 Tab', '50-tab-manage': '管理 Tab', '60-common': '公共选择页与组件', ...NODE_BY_FRAG };
  const rootOf = (r) => r.split('/').slice(0, r.startsWith('pages/subpackage/') ? 3 : 2).join('/');
  for (const doc of architectureDocs()) {
    const relDoc = path.relative(DOCS, doc);
    const docNode = DOC_NODE[path.basename(path.dirname(doc))];
    const nodePref = docNode ? [`node:${docNode}`] : [];
    for (const t of mdTables(rd(doc))) {
      const h = t.header.join(' ');
      if (/原生页/.test(t.header[0])) {
        const prefix = (t.header[0].match(/`([^`]+\/)`/) || [])[1] || '';
        for (const row of t.rows) {
          const newToks = [...row[0].matchAll(/`([^`]+)`/g)].map((x) => x[1]);
          const nr = newToks.map((x) => resolveTok(prefix && !x.includes('/' + x.split('/')[0] + '/') && !x.startsWith(prefix) && !/^(pages|subpages|compon|components)\//.test(x) ? prefix + x : x, newSet, lowerNew)).filter(Boolean);
          if (!nr.length) continue;
          const oldCell = row[row.length - 1];
          const prefer = [...new Set(nr.map(rootOf))];
          const olds = new Set();
          if (/同名|同路由/.test(oldCell)) for (const n of nr) { const o = sameName(n, oldSet, lowerOld); if (o) olds.add(o); }
          const toks = /`/.test(oldCell) ? [...oldCell.matchAll(/`([^`]+)`/g)].map((x) => x[1]) : [...oldCell.matchAll(/-?[A-Za-z][\w-]*(?:\/[\w-]+)*/g)].map((x) => x[0]);
          let ctx = []; let prevTok = '';
          for (let tok of toks) {
            // 缩写「content-select-listnrk · -listsc」→ content-select-listsc
            if (tok.startsWith('-') && prevTok) { const head = tok.match(/^-[A-Za-z]+/)[0]; const at = prevTok.lastIndexOf(head); tok = at > 0 ? prevTok.slice(0, at) + tok : tok.slice(1); }
            prevTok = tok;
            if (/^taro-base|^src\//.test(tok)) continue;
            const o = resolveTok(tok, oldSet, lowerOld, [...ctx, ...prefer, ...nodePref]);
            if (o) { olds.add(o); ctx = [rootOf(o)]; }
          }
          for (const o of olds) for (const n of nr) add(o, n, relDoc + ' 原生路由');
        }
      } else if (/原页面/.test(t.header[0]) && /去向/.test(h)) {
        for (const row of t.rows) {
          const status = row[1] || '';
          if (!/重构|合并|移交/.test(status) || /不重构/.test(status)) continue;
          const olds = []; let ctx = [];
          for (const tok of [...row[0].matchAll(/`([^`]+)`/g)].map((x) => x[1])) {
            const o = resolveTok(tok, oldSet, lowerOld, [...ctx, ...nodePref]);
            if (o) { olds.push(o); ctx = [rootOf(o)]; }
          }
          const dest = row[row.length - 1];
          for (const o of olds) {
            const targets = [];
            if (/同名|同路由/.test(dest)) { const n = sameName(o, newSet, lowerNew); if (n) targets.push(n); }
            for (const tok of [...dest.matchAll(/`([^`]+)`/g)].map((x) => x[1])) { const n = resolveTok(tok, newSet, lowerNew, [rootOf(o)]); if (n) targets.push(n); }
            for (const n of targets) add(o, n, relDoc + ' 原页面去向');
          }
        }
      }
    }
  }
  const mapping = {};
  for (const p of oldList) {
    const o = p.route;
    const man = manual[o] || {};
    let routes = []; let how = '';
    if (man.newRoute) { routes = [].concat(man.newRoute); how = 'manual'; }
    else if (p.newRoute) { routes = [p.newRoute]; how = 'tab'; }
    else if (fromDocs[o]) { routes = [...fromDocs[o].routes]; how = [...fromDocs[o].src].join('；'); }
    else if (newSet.has(o)) { routes = [o]; how = '同路径'; }
    else if (lowerNew.has(o.toLowerCase())) { routes = [lowerNew.get(o.toLowerCase())]; how = '同路径（大小写）'; }
    const pm = pageMap[o] || {};
    const alias = [o, lowerNew.get(o.toLowerCase())].filter((r) => r && newSet.has(r) && !routes.includes(r));
    mapping[o] = {
      newRoutes: routes.filter((r) => newSet.has(r)), how,
      aliases: [...new Set(alias)], // 同路径的新页（多为旧路由兼容重定向壳）
      inScope: p.newRoute ? true : pm.inScope !== undefined ? pm.inScope : false,
      nodeText: p.newRoute ? p.node : pm.nodeText || '（页面表无此页）',
      pmNode: p.node || pm.node || '无节点',
      title: pm.title || '',
    };
  }
  return mapping;
}

// ════════════════════════════════════════════════════════════════════════════
// 八 · 比对与输出
// ════════════════════════════════════════════════════════════════════════════
function uniqEndpoints(list) {
  const m = new Map();
  for (const e of list) {
    if (!m.has(e.key)) m.set(e.key, { ...e, via: new Set([e.via]) });
    else { const x = m.get(e.key); x.via.add(e.via); x.infra = x.infra && e.infra; if (!e.infra && x.file !== e.file && !x.fileBiz) { x.file = e.file; x.fileBiz = true; } }
  }
  return [...m.values()].map((e) => ({ ...e, via: [...e.via] }));
}
const fuzzyRe = (p) => new RegExp('^' + p.split('/').map((s) => (s === '{}' ? '[^/]+' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('/') + '$');
function fuzzyMatch(key, keys) {
  const [m, p] = key.split(' ');
  const re = fuzzyRe(p);
  return [...keys].filter((k) => { const [m2, p2] = k.split(' '); return m2 === m && k !== key && (re.test(p2) || fuzzyRe(p2).test(p)); });
}

function loadManual() {
  let manual = {};
  if (exists(MANUAL)) try { manual = JSON.parse(rd(MANUAL)); } catch { console.error('manual.json 解析失败，按空处理'); }
  // 回收台账里人工改过的状态
  let lastWritten = {};
  try { lastWritten = JSON.parse(rd(LEDGER_STATE)); } catch { /* 首次运行 */ }
  if (exists(LEDGER)) {
    for (const line of rd(LEDGER).split('\n')) {
      const cells = line.replace(/\\\|/g, '\u0000').replace(/^\||\|\s*$/g, '').split('|');
      if (cells.length !== 7) continue; // 只认逐页对齐表（7 列）
      const m = cells[0].match(/`([^`]+)`/);
      if (!m) continue;
      const st = cells[6].replace(/\u0000/g, '|').trim();
      // 与上次写进台账的值不同 = 有人改了台账 → 以台账为准；否则以 manual.json 为准（允许直接改 manual.json）
      const last = lastWritten[m[1]] != null ? lastWritten[m[1]] : '待核';
      if (st && st !== last && !/^`/.test(st)) manual[m[1]] = { ...(manual[m[1]] || {}), status: st };
    }
  }
  return manual;
}
const esc = (s) => String(s).replace(/\|/g, '\\|');
function listCell(items, n = 5) {
  if (!items.length) return '—';
  const head = items.slice(0, n).map((x) => `\`${esc(x)}\``).join(' · ');
  return items.length > n ? `${head} · 等 ${items.length} 条` : head;
}

async function main() {
  const t0 = Date.now();
  const oldList = [...oldPages(), ...OLD_TABS.map((t) => ({ ...t, root: path.dirname(t.entry) }))];
  const newList = newPages();
  OLD_ROUTES = new Set(oldList.filter((p) => !p.newRoute).map((p) => p.route));
  NEW_ROUTES = new Set(newList.filter((p) => !p.route.startsWith('components/')).map((p) => p.route));
  OLD_PAGE_DIRS = [...new Set(oldList.map((p) => path.join(OLD_SRC, path.dirname(p.entry || p.route))))];
  const pageMap = parsePageMapAll();
  const manual = loadManual();
  const mapping = buildMapping(oldList, newList, pageMap, manual);

  // 新版逐页
  const newScan = {};
  for (const p of newList) {
    const r = await scanNewUnit(p.base);
    newScan[p.route] = { node: p.node, endpoints: uniqEndpoints(r.endpoints), unresolved: r.unresolved, nav: [...r.nav].filter((x) => x !== p.route).sort(), labels: [...r.labels], text: new Set([...r.labels, ...r.text]), files: r.files };
  }
  const svcIdx = await serviceIndex();
  const newEpIndex = new Map(); // key → [new routes]
  for (const [route, s] of Object.entries(newScan)) if (route !== 'pages/page-tabBar/index') for (const e of s.endpoints) { if (!newEpIndex.has(e.key)) newEpIndex.set(e.key, []); newEpIndex.get(e.key).push(route); }

  // 老版逐页 + 比对
  const pages = [];
  const newToOld = {};
  for (const p of oldList) for (const n of mapping[p.route].newRoutes) (newToOld[n] = newToOld[n] || []).push(p.route);
  for (const p of oldList) {
    const s = scanOldPage(p);
    const mp = mapping[p.route];
    const eps = uniqEndpoints(s.endpoints);
    const bizEps = eps.filter((e) => !e.infra);
    const newEps = new Set(mp.newRoutes.flatMap((n) => (newScan[n] ? newScan[n].endpoints.filter((e) => !e.infra).map((e) => e.key) : [])));
    const newEpsAll = new Set(mp.newRoutes.flatMap((n) => (newScan[n] ? newScan[n].endpoints.map((e) => e.key) : [])));
    const covered = []; const missing = [];
    for (const e of bizEps) {
      if (newEpsAll.has(e.key)) { covered.push(e.show); continue; }
      const moved = (newEpIndex.get(e.key) || []).filter((r) => !mp.newRoutes.includes(r));
      const fuzzy = fuzzyMatch(e.key, newEps).map((k) => display(k.split(' ')[1]));
      missing.push({ endpoint: e.show, key: e.key, via: e.via, movedTo: moved, approx: fuzzy, inService: [...(svcIdx.get(e.key) || [])] });
    }
    const navCovered = []; const navMissing = []; const navNA = [];
    const newNav = new Set(mp.newRoutes.flatMap((n) => (newScan[n] ? newScan[n].nav : [])));
    for (const t of [...s.nav].sort()) {
      const tm = mapping[t];
      if (!tm || !tm.inScope) { navNA.push(t); continue; }
      const targets = tm.newRoutes;
      if ([...targets, ...tm.aliases].some((x) => newNav.has(x) || mp.newRoutes.includes(x))) navCovered.push(t);
      else navMissing.push({ target: t, expect: targets });
    }
    const newLabels = new Set(mp.newRoutes.flatMap((n) => (newScan[n] ? [...newScan[n].text] : [])));
    const oldLabels = [...s.labels];
    const allOldForNew = new Set();
    for (const n of mp.newRoutes) for (const o of newToOld[n] || []) allOldForNew.add(o);
    pages.push({
      old: p.route, title: mp.title, oldNode: mp.nodeText, inScope: mp.inScope,
      node: mp.newRoutes.length ? newList.find((x) => x.route === mp.newRoutes[0]).node : mp.pmNode,
      newRoutes: mp.newRoutes, mapping: mp.how,
      status: (manual[p.route] && manual[p.route].status) || '待核',
      note: (manual[p.route] && manual[p.route].note) || '',
      endpoints: { old: bizEps.map((e) => ({ endpoint: e.show, key: e.key, via: e.via, file: e.file })), infra: eps.filter((e) => e.infra).map((e) => e.show), covered, missing, unresolved: s.unresolved },
      nav: { old: [...s.nav].sort(), covered: navCovered, missing: navMissing, outOfScope: navNA },
      labels: { old: oldLabels, missingInNew: mp.newRoutes.length ? oldLabels.filter((l) => !newLabels.has(l)) : [] },
      files: s.files, error: s.error,
    });
  }
  // 新增接口（新页面用到、承接的所有老页面都没用到）
  const newOnly = {};
  for (const [n, olds] of Object.entries(newToOld)) {
    const oldKeys = new Set();
    for (const o of olds) for (const e of scanCacheOld(pages, o)) oldKeys.add(e);
    newOnly[n] = newScan[n] ? newScan[n].endpoints.filter((e) => !e.infra && !oldKeys.has(e.key)).map((e) => e.show) : [];
  }
  for (const pg of pages) pg.endpoints.newOnly = [...new Set(pg.newRoutes.flatMap((n) => newOnly[n] || []))];
  const aliasRoutes = new Set(Object.values(mapping).flatMap((m) => m.aliases));
  const unmappedNew = newList.filter((n) => !newToOld[n.route] && !aliasRoutes.has(n.route)).map((n) => n.route);

  // ---- 输出 inventory.json ----
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const inventory = {
    generatedAt: new Date().toISOString(), oldSrc: OLD_SRC, taroBase: TARO_BASE,
    totals: totals(pages), pages,
    newPages: Object.fromEntries(Object.entries(newScan).map(([k, v]) => [k, { node: v.node, endpoints: v.endpoints.map((e) => ({ endpoint: e.show, via: e.via, file: e.file, infra: e.infra })), unresolved: v.unresolved, nav: v.nav, labels: v.labels, files: v.files, hostsOld: newToOld[k] || [] }])),
    newPagesWithoutOld: unmappedNew,
    serviceIndex: Object.fromEntries([...svcIdx].map(([k, v]) => [k, [...v]])),
  };
  fs.writeFileSync(path.join(OUT_DIR, 'inventory.json'), JSON.stringify(inventory, null, 1));

  // ---- manual.json（保留人工字段，补齐键）----
  const man2 = {};
  for (const pg of pages) {
    const m = manual[pg.old] || {};
    if (m.status || m.note || m.newRoute) man2[pg.old] = { ...m };
  }
  fs.writeFileSync(MANUAL, JSON.stringify(man2, null, 2) + '\n');

  writeLedger(pages, inventory.totals, unmappedNew);
  printSummary(pages, inventory.totals, Date.now() - t0);
  process.exit(0);
}
const oldKeyCache = new Map();
function scanCacheOld(pages, route) {
  if (!oldKeyCache.size) for (const p of pages) oldKeyCache.set(p.old, p.endpoints.old.map((e) => e.key));
  return oldKeyCache.get(route) || [];
}
function totals(pages) {
  const inScope = pages.filter((p) => p.inScope);
  const sum = (arr, f) => arr.reduce((a, p) => a + f(p), 0);
  return {
    oldPages: pages.length, inScope: inScope.length,
    mapped: inScope.filter((p) => p.newRoutes.length).length, unmappedInScope: inScope.filter((p) => !p.newRoutes.length).map((p) => p.old),
    endpoints: { old: sum(inScope, (p) => p.endpoints.old.length), covered: sum(inScope, (p) => p.endpoints.covered.length), missing: sum(inScope, (p) => p.endpoints.missing.length),
      missingMoved: sum(inScope, (p) => p.endpoints.missing.filter((m) => m.movedTo.length).length), unresolved: sum(inScope, (p) => p.endpoints.unresolved.length) },
    nav: { old: sum(inScope, (p) => p.nav.old.length - p.nav.outOfScope.length), covered: sum(inScope, (p) => p.nav.covered.length), missing: sum(inScope, (p) => p.nav.missing.length) },
  };
}
const shortRoute = (r) => r.replace(/\/index$/, '').split('/').slice(-2).join('/');
function missingCell(p) {
  return listCell(p.endpoints.missing.map((m) => m.endpoint + (m.movedTo.length ? ` → 已在 ${shortRoute(m.movedTo[0])}${m.movedTo.length > 1 ? ` 等 ${m.movedTo.length} 页` : ''}` : m.approx.length ? ` ≈ ${m.approx[0]}` : '')));
}
function writeLedger(pages, tot, unmappedNew) {
  const byNode = new Map(NODE_ORDER.map((n) => [n, []]));
  for (const p of pages) { if (!byNode.has(p.node)) byNode.set(p.node, []); byNode.get(p.node).push(p); }
  const L = [];
  L.push('---', 'title: 功能对齐台账', 'subtitle: 老页面逐页对新页面 · 接口与跳转覆盖 · 脚本生成 + 人工状态（tools/parity/scan.mjs）', 'audience: internal', 'state: 草案', `updated: ${TODAY}`,
    'sources: [tools/parity/scan.mjs, tools/parity/out/inventory.json, tools/parity/manual.json, docs/design/99-appendix/page-map-all.md, docs/design/*/*-architecture.md, src/app.config.ts, taro-base/services/**, miniprogram/services/*.js]', '---', '');
  L.push('> **一分钟读懂**',
    '> **① 这页答什么** —— 老版每个页面的接口与跳转，在承接它的新页面里有没有；缺的是真缺、挪到别的页，还是有意不做。',
    `> **② 总数** —— 老页面 ${tot.oldPages}（范围内 ${tot.inScope}，已映射 ${tot.mapped}）；范围内接口 ${tot.endpoints.old} 条，覆盖 ${tot.endpoints.covered}、缺失 ${tot.endpoints.missing}（其中 ${tot.endpoints.missingMoved} 条已在别的新页）；跳转 ${tot.nav.old} 条，覆盖 ${tot.nav.covered}、缺失 ${tot.nav.missing}。`,
    '> **③ 怎么读** —— 「缺失接口」后缀 `→ 已在 X` = 接口在别的新页面用到（多为拆页 / 合并，核一下即可）；`≈ Y` = 承接页有路径相近的接口（参数位不同），需人工判断。接口按「方法 + 归一路径」比对，`SC:` = `/sc/v1/sellers/{sellerId}`。',
    '> **④ 状态列** —— 人工填写：`待核` / `已对齐` / `有意不做（决策号）` / `缺口`。可直接改本页表格或 `tools/parity/manual.json`，重跑 `node tools/parity/scan.mjs` 不会冲掉。',
    '> **⑤ 精度** —— 静态 + 沙箱探测，接口只认能确定的；无法静态确定的记为 unresolved（见 inventory.json），不猜。已知误差见文末。', '');
  L.push('## 一 · 按模块汇总', '', '{cols: 24% 10% 22% 22% auto}', '', '| 模块 | 页面（范围内） | 接口 老 / 覆盖 / 缺失 | 跳转 老 / 覆盖 / 缺失 | 未映射 |', '|---|---|---|---|---|');
  const modStat = (arr) => {
    const s = arr.filter((p) => p.inScope);
    const sum = (f) => s.reduce((a, p) => a + f(p), 0);
    return { n: s.length, eo: sum((p) => p.endpoints.old.length), ec: sum((p) => p.endpoints.covered.length), em: sum((p) => p.endpoints.missing.length),
      no: sum((p) => p.nav.covered.length + p.nav.missing.length), nc: sum((p) => p.nav.covered.length), nm: sum((p) => p.nav.missing.length), un: s.filter((p) => !p.newRoutes.length).length };
  };
  for (const [node, arr] of byNode) {
    if (!arr.filter((p) => p.inScope).length) continue;
    const st = modStat(arr);
    L.push(`| ${node} | ${st.n} | ${st.eo} / ${st.ec} / ${st.em} | ${st.no} / ${st.nc} / ${st.nm} | ${st.un || ''} |`);
  }
  L.push('');
  let sec = 2;
  const cn = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '二十一', '二十二', '二十三', '二十四', '二十五', '二十六', '二十七'];
  for (const [node, arr] of byNode) {
    const s = arr.filter((p) => p.inScope);
    if (!s.length) continue;
    const st = modStat(arr);
    L.push(`## ${cn[sec++]} · ${node}`, '');
    L.push(`页面 ${st.n} · 接口 老 ${st.eo} / 覆盖 ${st.ec} / 缺失 ${st.em} · 跳转 老 ${st.no} / 覆盖 ${st.nc} / 缺失 ${st.nm}`, '');
    L.push('{cols: 17% 15% 7% 24% 7% 18% auto}', '', '| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |', '|---|---|---|---|---|---|---|');
    for (const p of s.sort((a, b) => a.old.localeCompare(b.old))) {
      const nr = p.newRoutes.length ? p.newRoutes.map((r) => `\`${r}\``).join(' · ') : '**未映射**';
      const navTot = p.nav.covered.length + p.nav.missing.length;
      const navMiss = listCell(p.nav.missing.map((m) => m.target), 4);
      const unr = p.endpoints.unresolved.length ? `（+${p.endpoints.unresolved.length} 未解析）` : '';
      L.push(`| \`${p.old}\` | ${nr} | ${p.endpoints.covered.length}/${p.endpoints.old.length}${unr} | ${missingCell(p)} | ${p.nav.covered.length}/${navTot} | ${navMiss} | ${esc(p.status)} |`);
    }
    L.push('');
  }
  L.push(`## ${cn[sec++]} · 不在范围的老页面`, '', 'page-map-all 标为不重构 / 待定 / 规划 / 暂不做的页面，只列接口与跳转数供参考，不比对。', '');
  L.push('{cols: 44% 30% 10% auto}', '', '| 老页面 | 页面表标注 | 接口 | 跳转 |', '|---|---|---|---|');
  for (const p of pages.filter((x) => !x.inScope).sort((a, b) => a.old.localeCompare(b.old))) L.push(`| \`${p.old}\` | ${esc(p.oldNode)} | ${p.endpoints.old.length} | ${p.nav.old.length} |`);
  L.push('');
  L.push(`## ${cn[sec++]} · 没有老页面承接的新页面`, '', unmappedNew.length ? unmappedNew.map((r) => `\`${r}\``).join(' · ') : '无', '');
  L.push(`## ${cn[sec++]} · 已知误差与用法`, '', '{cols: 22% auto}', '', '| 项 | 说明 |', '|---|---|',
    '| 重跑 | `node tools/parity/scan.mjs`；全量数据在 `tools/parity/out/inventory.json`（每条接口的来源调用与文件、未解析片段、操作文案差异、新增接口、服务函数索引） |',
    '| 状态保存 | 本页「状态」列或 `tools/parity/manual.json`（`{ "<老路由>": { "status", "note", "newRoute" } }`）；两处都改时以台账为准；`newRoute` 可手工纠正映射 |',
    '| 映射来源 | manual.json → 各节点架构「原生路由」「原页面去向」表 → 同路径；五个 Tab 组件固定对应。同路径的旧路由重定向壳只用于跳转比对 |',
    '| 老版范围 | 页面入口 + 同分包内真正用到的本地组件（≤3 层）+ `taro-base/pages/**`；不跟随 `taro-base/components`（选人、标签等公共浮层的接口不计入）。服务 / store / utils 等函数模块只经调用计入 |',
    '| 新版范围 | 页面 + `usingComponents`（≤2 层）。服务函数在 vm 沙箱里探测执行（拦截请求层，不发网络），实参取调用点字面量，否则取同文件 `键: 字面量` 候选或任意值 |',
    '| 基础设施接口 | 登录、企业 / 员工信息等 `utils/` 发起的请求两边都不计入比对（老版列在 inventory 的 infra） |',
    '| 假阳性（老版多算） | 老页面里没被调用的死函数、拷贝来的模板代码（如 manage-rule 里的任务 / 计划接口）照样计入；老版本（oldVersion）分支与新版本分支不区分；与服务同名的局部变量调用到同名方法时会误计 |',
    '| 假阴性（新版少算） | 新版服务函数按参数分支选 URL 时只记走到的分支（分派表 `KIND[kind]` 已逐键代入）；动态拼出的跳转（变量 URL、组件属性传入）只认能求值的；接口 / 跳转在全局组件以外的深层模块里也可能漏 |',
    '| 未解析 | 老版调用了服务里不存在的方法（`shop.getWithSellerId`、`poi.shopsCount`，运行时即报错）记为未解析；`{}` 表示路径参数，`≈` 只是路径形状相近 |',
    '| 操作文案 | 只做参考（inventory.json `labels`）：老版取带 onClick 元素与 ActionSheet 文字，新版取全部 WXML 文本与字符串字面量 |', '');
  fs.writeFileSync(LEDGER, L.join('\n'));
  fs.writeFileSync(LEDGER_STATE, JSON.stringify(Object.fromEntries(pages.filter((p) => p.inScope).map((p) => [p.old, p.status])), null, 1));
}
function printSummary(pages, tot, ms) {
  const lines = [];
  lines.push(`功能对齐盘点（${(ms / 1000).toFixed(1)}s）`);
  lines.push(`老页面 ${tot.oldPages} · 范围内 ${tot.inScope} · 已映射 ${tot.mapped} · 范围内未映射 ${tot.unmappedInScope.length}`);
  lines.push(`接口：老 ${tot.endpoints.old} · 覆盖 ${tot.endpoints.covered} · 缺失 ${tot.endpoints.missing}（已在别页 ${tot.endpoints.missingMoved}）· 未解析 ${tot.endpoints.unresolved}`);
  lines.push(`跳转：老 ${tot.nav.old} · 覆盖 ${tot.nav.covered} · 缺失 ${tot.nav.missing}`);
  lines.push('缺失接口最多的 20 页（范围内）：');
  const top = pages.filter((p) => p.inScope).sort((a, b) => b.endpoints.missing.length - a.endpoints.missing.length).slice(0, 20);
  for (const p of top) lines.push(`  ${String(p.endpoints.missing.length).padStart(3)}  ${p.old}  →  ${p.newRoutes.join(', ') || '未映射'}`);
  lines.push(`输出：${path.relative(ROOT, path.join(OUT_DIR, 'inventory.json'))} · ${path.relative(ROOT, LEDGER)}`);
  console.log(lines.join('\n'));
}

main().catch((e) => { console.error(e); process.exit(1); });
