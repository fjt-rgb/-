#!/usr/bin/env node
/**
 * 生成 miniprogram/app.json = tools/app-base.json + tools/app-pages/*.json
 * 片段格式：{ "subpackages": [{ "root", "name", "pages": [] }], "preloadRule": { "<page>": { "packages": [], "network": "all" } } }
 * 检查：分包 root 不重复、每个页面的 .js/.wxml/.json 存在。
 * 用法：node tools/gen-app-json.mjs            合成并写 app.json
 *       node tools/gen-app-json.mjs --only shop  只检查 tools/app-pages/shop.json（不写 app.json，并行开发用）
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const mp = path.join(root, 'miniprogram');
const app = JSON.parse(fs.readFileSync(path.join(root, 'tools/app-base.json'), 'utf8'));
app.subpackages = [];
app.preloadRule = {};
const roots = new Set();
const problems = [];
const onlyIdx = process.argv.indexOf('--only');
const only = onlyIdx > -1 ? process.argv[onlyIdx + 1] : null;
for (const f of fs.readdirSync(path.join(root, 'tools/app-pages')).filter((x) => x.endsWith('.json') && (!only || x === `${only}.json`)).sort()) {
  const frag = JSON.parse(fs.readFileSync(path.join(root, 'tools/app-pages', f), 'utf8'));
  for (const sp of frag.subpackages || []) {
    if (roots.has(sp.root)) problems.push(`${f}: 分包 root 重复 ${sp.root}`);
    roots.add(sp.root);
    app.subpackages.push(sp);
    for (const p of sp.pages) {
      for (const ext of ['.js', '.wxml', '.json']) {
        if (!fs.existsSync(path.join(mp, sp.root, p + ext))) problems.push(`${f}: 缺 ${sp.root}/${p}${ext}`);
      }
    }
  }
  for (const [page, rule] of Object.entries(frag.preloadRule || {})) {
    const cur = app.preloadRule[page];
    app.preloadRule[page] = cur ? { ...cur, ...rule, packages: [...new Set([...(cur.packages || []), ...(rule.packages || [])])] } : rule;
  }
  if (frag.plugins) Object.assign(app.plugins, frag.plugins);
}
for (const p of app.pages) if (!fs.existsSync(path.join(mp, p + '.js'))) problems.push(`主包缺 ${p}.js`);
if (!only) fs.writeFileSync(path.join(mp, 'app.json'), JSON.stringify(app, null, 2) + '\n');
const pages = app.pages.length + app.subpackages.reduce((n, s) => n + s.pages.length, 0);
console.log(`app.json: ${app.subpackages.length} 个分包 · ${pages} 页`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
