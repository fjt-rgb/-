#!/usr/bin/env node
/**
 * 性能基线（静态部分）：包体积 + 依赖可达性 + 长列表 / 图片风险扫描；合并运行时结果出报告。
 *
 * 用法：
 *   node tools/perf/measure.mjs                 静态测量 → tools/perf/out/static.json
 *   node tools/perf/measure.mjs --report [tag]  合并 static.json + runtime.json → out/<tag|baseline>.json + .md
 *   （运行时部分见 tools/perf/runtime.js，经开发者工具自动化端口跑）
 *
 * 包体积口径：
 *   - 源码字节（raw）：按 app.json 分包 root 归属，未被任何页面 / 组件 / require / 引用到的文件不计（同 ignoreUploadUnusedFiles）；
 *   - 估算上传体积（est）：JS 去注释 / 压空白、wxml/wxss/json 压空白后的字节（近似开发者工具 minified 产物，不含其框架注入代码）；
 *   - 真实上传体积以开发者工具「详情 → 代码依赖分析」或 cli preview --info-output 为准（需登录，可选，见 runtime 报告）。
 * 限制：主包 ≤ 2MB，单分包 ≤ 2MB，总包 ≤ 20MB。
 */
import fs from 'node:fs';
import path from 'node:path';

// PERF_ROOT：测别的源码树（如 git archive 出来的基线版本）
const ROOT = process.env.PERF_ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const MP = path.join(ROOT, 'miniprogram');
const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), 'out');
fs.mkdirSync(OUT, { recursive: true });
const MB = 1024 * 1024;
const LIMIT = { main: 2 * MB, sub: 2 * MB, total: 20 * MB };

const app = JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8'));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const rel = (f) => path.relative(MP, f).split(path.sep).join('/');
const exists = (f) => fs.existsSync(f) && fs.statSync(f).isFile();
const subs = app.subpackages.map((s) => ({ ...s, root: s.root.replace(/\/$/, '') }));
const pkgOf = (r) => { const s = subs.find((x) => r === x.root || r.startsWith(`${x.root}/`)); return s ? s.root : '__main__'; };

/* ---------------- 依赖图：页面 → 组件 / require / import / 本地图片 ---------------- */
const edges = new Map(); // file -> Set(file)
const addEdge = (a, b) => { if (!edges.has(a)) edges.set(a, new Set()); edges.get(a).add(b); };
function resolveJs(from, spec) {
  const base = spec.startsWith('/') ? path.join(MP, spec) : path.resolve(path.dirname(from), spec);
  for (const c of [base, `${base}.js`, path.join(base, 'index.js')]) if (exists(c)) return c;
  return null;
}
function compFiles(base) { return ['.js', '.json', '.wxml', '.wxss'].map((e) => base + e).filter(exists); }
function resolveComp(fromJson, spec) {
  if (spec.startsWith('plugin://')) return null;
  const base = spec.startsWith('/') ? path.join(MP, spec) : path.resolve(path.dirname(fromJson), spec);
  if (exists(`${base}.js`)) return base;
  if (exists(path.join(base, 'index.js'))) return path.join(base, 'index');
  return null;
}
const visited = new Set();
function visit(f, owner) {
  if (!f || visited.has(f)) return;
  visited.add(f);
  const src = /\.(js|json|wxml|wxss|wxs)$/.test(f) ? fs.readFileSync(f, 'utf8') : '';
  const link = (t) => { if (t && exists(t)) { addEdge(f, t); visit(t); } };
  if (f.endsWith('.js') || f.endsWith('.wxs')) {
    for (const m of src.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) link(resolveJs(f, m[1]));
  }
  if (f.endsWith('.json')) {
    let j = {}; try { j = JSON.parse(src); } catch (e) { /* 坏 json 由 check.mjs 报 */ }
    const comps = { ...(j.usingComponents || {}), ...Object.fromEntries(Object.entries(j.componentGenerics || {}).map(([k, v]) => [k, v && v.default]).filter(([, v]) => v)) };
    for (const spec of Object.values(comps)) { const b = resolveComp(f, spec); if (b) compFiles(b).forEach(link); }
  }
  if (f.endsWith('.wxml')) {
    for (const m of src.matchAll(/<(?:import|include|wxs)\s[^>]*src=["']([^"']+)["']/g)) {
      const t = m[1].startsWith('/') ? path.join(MP, m[1]) : path.resolve(path.dirname(f), m[1]);
      link(exists(t) ? t : exists(`${t}.wxml`) ? `${t}.wxml` : null);
    }
  }
  if (f.endsWith('.wxss')) {
    for (const m of src.matchAll(/@import\s+["']([^"']+)["']/g)) link(m[1].startsWith('/') ? path.join(MP, m[1]) : path.resolve(path.dirname(f), m[1]));
  }
  if (/\.(wxml|wxss|js|json)$/.test(f)) {
    // 本地静态资源引用（/assets/... 或相对 .png/.svg 等）
    for (const m of src.matchAll(/["'(]((?:\/|\.{1,2}\/)[^"'()\s{}]+\.(?:png|jpe?g|gif|svg|webp))["')]/g)) {
      const t = m[1].startsWith('/') ? path.join(MP, m[1]) : path.resolve(path.dirname(f), m[1]);
      link(t);
    }
  }
}
const entries = [path.join(MP, 'app.js'), path.join(MP, 'app.json'), path.join(MP, 'app.wxss'), path.join(MP, 'sitemap.json')].filter(exists);
const pageList = [...app.pages, ...subs.flatMap((s) => s.pages.map((p) => `${s.root}/${p}`))];
for (const e of entries) visit(e);
for (const p of pageList) compFiles(path.join(MP, p)).forEach((f) => visit(f));
// 动态拼接的图标路径（manage 图标等）：assets 下按目录名在源码里出现过即视为在用
const allFiles = walk(MP).filter((f) => !/\/\.|node_modules/.test(f));
const srcBlob = allFiles.filter((f) => /\.(js|wxml|wxss|json)$/.test(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
for (const f of allFiles.filter((x) => /\/assets\//.test(x))) {
  const dir = path.dirname(rel(f)); if (srcBlob.includes(`/${dir}/`) || srcBlob.includes(`${dir}/`)) visit(f);
}

/* ---------------- 估算压缩体积 ---------------- */
function est(f) {
  const buf = fs.readFileSync(f);
  if (!/\.(js|wxml|wxss|json|wxs)$/.test(f)) return buf.length;
  let s = buf.toString('utf8');
  if (/\.(js|wxs)$/.test(f)) s = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
  if (f.endsWith('.wxml')) s = s.replace(/<!--[\s\S]*?-->/g, '');
  if (f.endsWith('.wxss')) s = s.replace(/\/\*[\s\S]*?\*\//g, '');
  s = s.replace(/\n\s+/g, '\n').replace(/[ \t]+/g, ' ');
  return Buffer.byteLength(s);
}

/* ---------------- 按包汇总 ---------------- */
const pkgs = {};
const unused = [];
for (const f of allFiles) {
  const r = rel(f);
  if (!visited.has(f)) { unused.push({ file: r, bytes: fs.statSync(f).size }); continue; }
  const k = pkgOf(r);
  const p = pkgs[k] || (pkgs[k] = { root: k, files: 0, raw: 0, est: 0, byExt: {}, list: [] });
  const sz = fs.statSync(f).size; const e = est(f);
  const ext = path.extname(f).slice(1);
  p.files += 1; p.raw += sz; p.est += e;
  p.byExt[ext] = (p.byExt[ext] || 0) + sz;
  p.list.push({ file: r, raw: sz, est: e });
}
// 跨包引用：子包引用主包文件（主包里只被分包用到的文件 = 可下沉候选）
const usedBy = new Map(); // mainFile -> Set(pkg)
for (const p of pageList) {
  const pk = pkgOf(p);
  const seen = new Set();
  const stack = compFiles(path.join(MP, p));
  while (stack.length) {
    const f = stack.pop(); if (seen.has(f)) continue; seen.add(f);
    if (pkgOf(rel(f)) === '__main__') { if (!usedBy.has(f)) usedBy.set(f, new Set()); usedBy.get(f).add(pk); }
    for (const t of edges.get(f) || []) stack.push(t);
  }
}
for (const e of entries) {
  const stack = [e]; const seen = new Set();
  while (stack.length) { const f = stack.pop(); if (seen.has(f)) continue; seen.add(f); if (!usedBy.has(f)) usedBy.set(f, new Set()); usedBy.get(f).add('__main__'); for (const t of edges.get(f) || []) stack.push(t); }
}
const mainOnlyForSubs = [];
for (const [f, set] of usedBy) {
  if (pkgOf(rel(f)) !== '__main__' || set.has('__main__')) continue;
  mainOnlyForSubs.push({ file: rel(f), bytes: fs.statSync(f).size, usedBy: [...set] });
}
// 按组件目录合并
const byDir = {};
for (const x of mainOnlyForSubs) { const d = path.dirname(x.file); const o = byDir[d] || (byDir[d] = { dir: d, bytes: 0, usedBy: new Set() }); o.bytes += x.bytes; x.usedBy.forEach((u) => o.usedBy.add(u)); }
const movable = Object.values(byDir).map((o) => ({ ...o, usedBy: [...o.usedBy] })).sort((a, b) => b.bytes - a.bytes);

const main = pkgs.__main__;
const subList = Object.values(pkgs).filter((p) => p.root !== '__main__').sort((a, b) => b.raw - a.raw);
const total = Object.values(pkgs).reduce((n, p) => ({ raw: n.raw + p.raw, est: n.est + p.est }), { raw: 0, est: 0 });
const largest = Object.values(pkgs).flatMap((p) => p.list).sort((a, b) => b.raw - a.raw).slice(0, 20);

/* ---------------- 长列表 / 图片风险扫描（源码） ---------------- */
const jsFiles = allFiles.filter((f) => f.endsWith('.js') && visited.has(f));
const risks = { concatAppend: [], pagedListUsers: [], fullListSetData: [] };
for (const f of jsFiles) {
  const s = fs.readFileSync(f, 'utf8');
  const r = rel(f);
  if (/paged-list/.test(s) && /behaviors\s*:/.test(s)) risks.pagedListUsers.push(r);
  // 追加分页：this.data.xxx.concat( / [...this.data.xxx, ...] 后整表 setData
  for (const m of s.matchAll(/this\.data\.(\w+)\.concat\(|\[\s*\.\.\.this\.data\.(\w+)\s*,/g)) risks.concatAppend.push(`${r}: ${m[1] || m[2]}`);
}
const imgNoThumb = [];
for (const f of allFiles.filter((x) => x.endsWith('.wxml') && visited.has(x))) {
  const s = fs.readFileSync(f, 'utf8');
  const n = (s.match(/<image\b/g) || []).length;
  if (n) imgNoThumb.push({ file: rel(f), images: n, thumbParam: /x-bce-process|x-oss-process|thumb\(/.test(s) });
}

const result = {
  at: new Date().toISOString(),
  limits: { mainMB: 2, subMB: 2, totalMB: 20 },
  main: { files: main.files, raw: main.raw, est: main.est, byExt: main.byExt, ok: main.raw <= LIMIT.main },
  subpackages: subList.map((p) => ({ root: p.root, files: p.files, raw: p.raw, est: p.est, ok: p.raw <= LIMIT.sub })),
  total: { ...total, ok: total.raw <= LIMIT.total },
  largestFiles: largest,
  unusedFiles: unused.sort((a, b) => b.bytes - a.bytes),
  mainOnlyUsedBySubpackages: movable,
  preloadRule: app.preloadRule || {},
  lazyCodeLoading: app.lazyCodeLoading || null,
  risks: { ...risks, wxmlWithImages: imgNoThumb.sort((a, b) => b.images - a.images) },
};

const args = process.argv.slice(2);
if (args[0] === '--compare') {
  // 前后对比：node tools/perf/measure.mjs --compare baseline after → out/compare.md
  const [a, b] = [args[1] || 'baseline', args[2] || 'after'];
  const A = JSON.parse(fs.readFileSync(path.join(OUT, `runtime-${a}.json`), 'utf8'));
  const B = JSON.parse(fs.readFileSync(path.join(OUT, `runtime-${b}.json`), 'utf8'));
  const kb = (n) => (n == null ? '—' : (n / 1024).toFixed(1));
  const L = [`# 运行时前后对比（${a} → ${b}）`, '', '| 页面 | 请求 | 串行深度 | 重复 | 加载期 setData KB | 触底 setData KB（第 2 页） | 内容就绪 ms（末次 setData） | 网络完成 ms |', '|---|---:|---:|---:|---:|---:|---:|---:|'];
  const sum = { a: { req: 0, sd: 0, bt: 0 }, b: { req: 0, sd: 0, bt: 0 } };
  for (const pa of A.pages) {
    const pb = B.pages.find((x) => x.id === pa.id);
    if (!pb || pa.error || pb.error) { L.push(`| ${pa.id} | 缺数据 | | | | | | |`); continue; }
    const arrow = (x, y, f = (v) => v) => (x === y ? `${f(x)}` : `${f(x)} → **${f(y)}**`);
    const bta = pa.bottom ? pa.bottom.bytes : null; const btb = pb.bottom ? pb.bottom.bytes : null;
    sum.a.req += pa.req.count; sum.b.req += pb.req.count; sum.a.sd += pa.setData.bytes; sum.b.sd += pb.setData.bytes; sum.a.bt += bta || 0; sum.b.bt += btb || 0;
    L.push(`| ${pa.id} | ${arrow(pa.req.count, pb.req.count)} | ${arrow(pa.req.depth, pb.req.depth)} | ${arrow(pa.req.dup, pb.req.dup)} | ${arrow(pa.setData.bytes, pb.setData.bytes, kb)} | ${bta == null ? '—' : arrow(bta, btb, kb)} | ${pa.setData.lastAt} / ${pb.setData.lastAt} | ${pa.req.netDoneAt} / ${pb.req.netDoneAt} |`);
  }
  L.push(`| **合计** | ${sum.a.req} → **${sum.b.req}** | | | ${kb(sum.a.sd)} → **${kb(sum.b.sd)}** | ${kb(sum.a.bt)} → **${kb(sum.b.bt)}** | | |`, '');
  L.push('时间列为模拟器读数（中位数），受网络波动影响大，只作参考；计数与体积列与设备无关。', '');
  fs.writeFileSync(path.join(OUT, 'compare.md'), `${L.join('\n')}\n`);
  console.log(`写出 tools/perf/out/compare.md；请求 ${sum.a.req}→${sum.b.req}，加载 setData ${kb(sum.a.sd)}→${kb(sum.b.sd)}KB，触底 ${kb(sum.a.bt)}→${kb(sum.b.bt)}KB`);
} else if (args[0] === '--report') {
  const tag = args[1] || 'baseline';
  const rt = fs.existsSync(path.join(OUT, `runtime-${tag}.json`)) ? JSON.parse(fs.readFileSync(path.join(OUT, `runtime-${tag}.json`), 'utf8')) : null;
  const merged = { tag, static: result, runtime: rt };
  fs.writeFileSync(path.join(OUT, `${tag}.json`), JSON.stringify(merged, null, 1));
  fs.writeFileSync(path.join(OUT, `${tag}.md`), report(merged));
  console.log(`写出 tools/perf/out/${tag}.json / ${tag}.md`);
} else {
  fs.writeFileSync(path.join(OUT, 'static.json'), JSON.stringify(result, null, 1));
  const kb = (n) => `${(n / 1024).toFixed(1)}KB`;
  console.log(`主包 ${kb(main.raw)}（估 ${kb(main.est)}，${main.files} 文件）· 分包 ${subList.length} 个 · 总 ${kb(total.raw)}（估 ${kb(total.est)}）`);
  console.log(`最大分包 ${subList.slice(0, 5).map((p) => `${p.root} ${kb(p.raw)}`).join(' / ')}`);
  console.log(`未引用文件 ${unused.length} 个 ${kb(unused.reduce((n, x) => n + x.bytes, 0))}；主包里只被分包用的目录 ${movable.length} 个 ${kb(movable.reduce((n, x) => n + x.bytes, 0))}`);
}

/* ---------------- 报告 ---------------- */
function report(m) {
  const kb = (n) => (n == null ? '—' : `${(n / 1024).toFixed(1)}`);
  const s = m.static; const L = [];
  L.push(`# 性能测量报告（${m.tag}）`, '', `静态：${s.at}；运行时：${m.runtime ? m.runtime.at : '未跑'}`, '');
  L.push('## 包体积（KB，源码字节 / 估算压缩）', '', '| 包 | 文件 | 源码 | 估算 | 限制内 |', '|---|---:|---:|---:|:-:|');
  L.push(`| 主包 | ${s.main.files} | ${kb(s.main.raw)} | ${kb(s.main.est)} | ${s.main.ok ? '是' : '否'} |`);
  for (const p of s.subpackages) L.push(`| ${p.root} | ${p.files} | ${kb(p.raw)} | ${kb(p.est)} | ${p.ok ? '是' : '否'} |`);
  L.push(`| **合计** | | **${kb(s.total.raw)}** | **${kb(s.total.est)}** | ${s.total.ok ? '是' : '否'} |`, '');
  L.push('最大文件：', '', ...s.largestFiles.slice(0, 10).map((f) => `- ${f.file} ${kb(f.raw)}KB`), '');
  L.push(`未被引用的文件（不上传）：${s.unusedFiles.length} 个`, '', ...s.unusedFiles.slice(0, 15).map((f) => `- ${f.file} ${kb(f.bytes)}KB`), '');
  L.push('主包里只被分包引用的目录（可下沉候选）：', '', ...s.mainOnlyUsedBySubpackages.slice(0, 20).map((d) => `- ${d.dir} ${kb(d.bytes)}KB ← ${d.usedBy.join(', ')}`), '');
  L.push(`preloadRule：${Object.keys(s.preloadRule).length ? JSON.stringify(s.preloadRule) : '无'}；lazyCodeLoading：${s.lazyCodeLoading}`, '');
  L.push(`源码风险：整表 concat 追加 ${s.risks.concatAppend.length} 处；分页行为使用者 ${s.risks.pagedListUsers.length} 个`, '');
  if (m.runtime) {
    const r = m.runtime;
    L.push('## 运行时（开发者工具模拟器，生产接口只读）', '');
    if (r.launch) L.push(`冷启动：${JSON.stringify(r.launch)}`, '');
    L.push('| 页面 | 路由→首渲(ms) | 请求 | 串行深度 | 重复 | 加载期 setData 次/KB | 触底 setData 次/KB | 数据内图片 | 网络完成/内容就绪(ms) |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|');
    for (const p of r.pages) {
      if (p.error) { L.push(`| ${p.id} | 失败：${String(p.error).slice(0, 60)} | | | | | | | |`); continue; }
      const sd = p.setData || {}; const sb = p.bottom || {};
      L.push(`| ${p.id} | ${p.perf && p.perf.firstRender != null ? p.perf.firstRender : '—'} | ${p.req.count} | ${p.req.depth} | ${p.req.dup} | ${sd.count}/${kb(sd.bytes)} | ${sb.count != null ? `${sb.count}/${kb(sb.bytes)}` : '—'} | ${p.images ? p.images.total : '—'} | ${p.req.netDoneAt} / ${sd.lastAt} |`);
    }
    L.push('');
    const dups = r.pages.filter((p) => p.req && p.req.dupList && p.req.dupList.length);
    if (dups.length) L.push('重复请求：', '', ...dups.map((p) => `- ${p.id}: ${p.req.dupList.join('; ')}`), '');
    const deep = r.pages.filter((p) => p.req && p.req.depth >= 3);
    if (deep.length) L.push('串行链 ≥3：', '', ...deep.map((p) => `- ${p.id}: ${p.req.chain.join(' → ')}`), '');
  }
  return `${L.join('\n')}\n`;
}
