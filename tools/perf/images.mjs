#!/usr/bin/env node
/**
 * 列表图片下载量估算：取 runtime-<tag>.json 里各列表页数据中的图片 URL，分别下载原图与 utils/thumb.wxs 规则下的缩略图，比较字节数。
 * 用法：node tools/perf/images.mjs [tag=img]  → tools/perf/out/images.json
 * 规则与 miniprogram/utils/thumb.wxs 一致：*.bcebos.com 的 jpg → @w_宽,l_1；*.aliyuncs.com 的 jpg/png/webp → ?x-oss-process=image/resize,w_宽。
 * 只统计应用了缩略图的列表页；宽度按卡片显示尺寸（整宽卡 750，小图 300）。
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), 'out');
const tag = process.argv[2] || 'img';
const rt = JSON.parse(fs.readFileSync(path.join(OUT, `runtime-${tag}.json`), 'utf8'));
const WIDTH = { 'list-poi': 750 };
const PAGES = ['list-task', 'list-plan', 'list-product', 'list-material', 'list-stream', 'list-activity', 'list-trade', 'list-poi', 'list-ip'];
const BCE = /^https?:\/\/[^/?#@]+\.bcebos\.com\/[^?#@]+\.jpe?g$/i;
const OSS = /^https?:\/\/[^/?#@]+\.aliyuncs\.com\/[^?#@]+\.(jpe?g|png|webp)$/i;
const thumb = (u, w) => (BCE.test(u) ? `${u}@w_${w},l_1` : OSS.test(u) ? `${u}?x-oss-process=image/resize,w_${w}` : u);
async function size(u) {
  for (let i = 0; i < 3; i += 1) {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) return null; return (await r.arrayBuffer()).byteLength; } catch (e) { /* 重试 */ }
  }
  return null;
}
const res = [];
for (const id of PAGES) {
  const p = rt.pages.find((x) => x.id === id);
  if (!p || !p.images || !p.images.all) continue;
  const w = WIDTH[id] || 300;
  let before = 0; let after = 0; let n = 0;
  for (const u of p.images.all) {
    const t = thumb(u, w);
    if (t === u) continue; // 图标等不处理的不计
    const [a, b] = await Promise.all([size(u), size(t)]);
    if (a == null || b == null) continue;
    before += a; after += b; n += 1;
  }
  res.push({ id, images: n, before, after });
  console.log(`${id}: ${n} 张 ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(0)}KB`);
}
fs.writeFileSync(path.join(OUT, 'images.json'), JSON.stringify({ at: new Date().toISOString(), pages: res }, null, 1));
