#!/usr/bin/env node
/**
 * 让旧套件类名（mp.css 的 .card / .row / .tag …、mock 自己 <style> 里的私有类）不渗进真组件层：
 * 给每个选择器的主体加 :where(:not(.rpage *))——零优先级，原有层叠顺序不变，只是对 .rpage（真实页面镜像）里的元素不再生效。
 *
 *   node _kit/isolate-legacy.mjs _kit/mp.css                 处理整份 css（已处理过的选择器跳过，可重复跑）
 *   node _kit/isolate-legacy.mjs 08-shop/index.html          处理 mock 里每个 <style> 块
 */
import fs from 'node:fs';

export const MARK = ':where(:not(.rpage *))';
const PSEUDO_EL = /(::?(?:before|after|placeholder|first-line|first-letter|selection|marker|-webkit-[\w-]+))$/;
const SKIP = /^(:root|html|body|\*|from|to|\d+%)$|^(html|body)[\s,>]|^html,|^\*\{/;

const one = (sel) => {
  const s = sel.trim();
  if (!s || s.includes(MARK) || SKIP.test(s)) return s;
  const m = PSEUDO_EL.exec(s);
  return m ? `${s.slice(0, m.index)}${MARK}${m[1]}` : `${s}${MARK}`;
};
const splitTop = (t) => { const out = []; let d = 0, cur = ''; for (const ch of t) { if (ch === '(' || ch === '[') d++; if (ch === ')' || ch === ']') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };

export function isolate(css) {
  let out = ''; let i = 0;
  while (i < css.length) {
    // 注释原样
    if (css.startsWith('/*', i)) { const j = css.indexOf('*/', i + 2); const k = j < 0 ? css.length : j + 2; out += css.slice(i, k); i = k; continue; }
    const open = css.indexOf('{', i);
    const com = css.indexOf('/*', i);
    if (open < 0) { out += css.slice(i); break; }
    if (com >= 0 && com < open) { out += css.slice(i, com); i = com; continue; }
    const prelude = css.slice(i, open);
    let d = 1, k = open + 1; while (k < css.length && d) { if (css[k] === '{') d++; else if (css[k] === '}') d--; k++; }
    const body = css.slice(open + 1, k - 1);
    const p = prelude.trim();
    if (/^@(media|supports|scope|layer|container)/.test(p)) out += `${prelude}{${isolate(body)}}`;
    else if (p.startsWith('@')) out += css.slice(i, k);
    else { const lead = prelude.match(/^\s*/)[0]; out += `${lead}${splitTop(p).map(one).join(',')}{${body}}`; }
    i = k;
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('isolate-legacy.mjs')) {
  for (const f of process.argv.slice(2)) {
    const src = fs.readFileSync(f, 'utf8');
    const res = f.endsWith('.css') ? isolate(src) : src.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, b, c) => a + isolate(b) + c);
    fs.writeFileSync(f, res);
    console.log(`${f}: ${(res.match(/:where\(:not\(\.rpage \*\)\)/g) || []).length} 个选择器已隔离`);
  }
}
