#!/usr/bin/env node
// 临时独立站点：不依赖外部的 feibing-neo-design 共享生成器，直接从 docs/design 渲染只读预览。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHome, homeStyles } from '../../docs/design/_site/home.mjs';

const args = new Map(process.argv.slice(2).map((arg) => {
  const [key, value = true] = arg.replace(/^--/, '').split('=');
  return [key, value];
}));
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const docs = path.join(repo, 'docs', 'design');
const site = path.join(docs, '_site');
const out = path.join(repo, '.site-dist');
const port = Number(args.get('port') || 7816);
const nav = JSON.parse(fs.readFileSync(path.join(site, 'nav.json'), 'utf8'));
const siteConfig = nav.site || {};
const audience = 'internal';
const visible = nav.chapters.flatMap((chapter) => (chapter.entities || []).map((entity) => ({
  ...entity,
  chapter: { id: chapter.id, dir: chapter.dir, title: chapter.title },
  href: `${chapter.dir}/${entity.slug}.html`,
  source: path.join(docs, chapter.dir, `${entity.slug}.md`),
}))).filter((entity) => !entity.audience || entity.audience === audience);

const esc = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (value) => String(value).trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');

function parseMarkdown(file) {
  const text = fs.readFileSync(file, 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = {};
  if (match) {
    for (const line of match[1].split('\n')) {
      const pair = line.match(/^(\w+):\s*(.*)$/);
      if (pair) meta[pair[1]] = pair[2].replace(/^\[|\]$/g, '').split(',').map((item) => item.trim());
    }
  }
  const raw = match ? match[2] : text;
  const toc = [];
  for (const line of raw.split('\n')) {
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (!heading) continue;
    const id = slug(heading[2]);
    toc.push({ id, level: heading[1].length, text: heading[2].replace(/[`*_]/g, '') });
  }
  const body = renderMarkdown(raw);
  const searchText = raw.replace(/!\[fig:[^\]]*\]/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return { meta, raw, body, toc, searchText };
}

function renderMarkdown(raw) {
  const lines = raw.split('\n');
  const html = [];
  let paragraph = [];
  let list = null;
  let fence = null;
  let table = null;
  const inline = (text) => esc(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => `<a href="${esc(href)}">${esc(label)}</a>`);
  const flushParagraph = () => {
    if (!paragraph.length) return;
    html.push(`<p>${inline(paragraph.join(' '))}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (!list) return;
    html.push(`</${list}>`);
    list = null;
  };
  const flushTable = () => {
    if (!table) return;
    html.push(`<table><thead><tr>${table.head.map((cell) => `<th>${inline(cell)}</th>`).join('')}</tr></thead><tbody>${table.rows.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    table = null;
  };
  const flushAll = () => { flushParagraph(); flushList(); flushTable(); };
  for (const line of lines) {
    if (fence !== null) {
      if (line.startsWith('```')) { html.push(`</pre>`); fence = null; } else html.push(esc(line));
      continue;
    }
    if (line.startsWith('```')) {
      flushAll();
      fence = line.slice(3).trim();
      html.push(`<pre class="language-${esc(fence)}">`);
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      flushAll();
      const level = heading[1].length;
      html.push(`<h${level} id="${slug(heading[2])}">${inline(heading[2])}</h${level}>`);
      continue;
    }
    if (/^\s*\{cols:/.test(line) || !line.trim()) { flushParagraph(); flushList(); flushTable(); continue; }
    if (line.startsWith('|')) {
      flushParagraph(); flushList();
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
      if (cells.every((cell) => /^:?-{2,}:?$/.test(cell))) continue;
      if (!table) table = { head: [], rows: [] };
      if (!table.head.length) table.head = cells; else table.rows.push(cells);
      continue;
    }
    flushTable();
    const ordered = line.match(/^\s*\d+\.\s+(.+)$/);
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (ordered || bullet) {
      flushParagraph();
      const kind = ordered ? 'ol' : 'ul';
      if (list !== kind) { flushList(); html.push(`<${kind}>`); list = kind; }
      html.push(`<li>${inline((ordered || bullet)[1])}</li>`);
      continue;
    }
    flushList();
    if (/^>\s?/.test(line)) { flushParagraph(); html.push(`<blockquote>${inline(line.replace(/^>\s?/, ''))}</blockquote>`); continue; }
    const fig = line.match(/^!\[fig:([^\]]+)\]$/);
    if (fig) { flushParagraph(); html.push(`<figure><img src="assets/figures/${esc(fig[1])}.html" alt="${esc(fig[1])}"><figcaption>${esc(fig[1])}</figcaption></figure>`); continue; }
    paragraph.push(line.trim());
  }
  flushAll();
  return html.join('\n');
}

function pageHtml(entity, doc) {
  const title = doc.meta.title?.[0] || entity.title;
  const subtitle = doc.meta.subtitle?.[0] || '';
  const toc = doc.toc.map((item) => `<a class="nd-toc-link nd-toc-${item.level}" href="#${esc(item.id)}">${esc(item.text)}</a>`).join('');
  const meta = [
    doc.meta.state?.[0] ? `<span>状态：${esc(doc.meta.state[0])}</span>` : '',
    doc.meta.updated?.[0] ? `<span>更新：${esc(doc.meta.updated[0])}</span>` : '',
  ].join('');
  return `<!doctype html>
<html lang="zh-CN" data-lang="zh">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · ${esc(siteConfig.title || '设计站')}</title><link rel="stylesheet" href="../_site.css"><style>.doc-shell{max-width:1180px;margin:0 auto;padding:32px 24px 80px}.doc-grid{display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:48px}.doc-main{min-width:0}.doc-title{font-size:32px;font-weight:700;margin:0 0 8px}.doc-subtitle{color:#666;margin:0 0 20px}.doc-meta{display:flex;gap:16px;color:#888;font-size:13px;margin-bottom:24px}.doc-toc{position:sticky;top:24px;align-self:start;border-left:1px solid rgba(0,0,0,.08);padding-left:16px;display:flex;flex-direction:column;gap:8px;font-size:13px}.nd-toc-1{font-weight:700}.nd-toc-2{padding-left:10px}.nd-toc-3,.nd-toc-4{padding-left:20px;color:#777}.markdown img{max-width:100%}.markdown table{border-collapse:collapse;width:100%;margin:16px 0}.markdown th,.markdown td{border:1px solid rgba(0,0,0,.1);padding:8px 12px;text-align:left}.markdown pre{overflow:auto;background:#f6f6f6;padding:14px;border-radius:8px}.markdown code{font-family:ui-monospace,Menlo,monospace}@media(max-width:900px){.doc-grid{grid-template-columns:1fr}.doc-toc{display:none}}</style></head>
<body class="ug-page">
<header class="ug-topbar"><a class="ug-brand" href="../index.html"><span class="nd-brand-mark" aria-hidden="true"></span><span>${esc(siteConfig.brand || '飞冰互联')} <small>设计站</small></span></a><span class="sol-audience a-internal">${esc(nav.audienceLabel?.[audience] || '内部')}</span></header>
<main class="doc-shell"><div class="doc-grid"><article class="markdown doc-main"><h1 class="doc-title">${esc(title)}</h1>${subtitle ? `<p class="doc-subtitle">${esc(subtitle)}</p>` : ''}${meta ? `<div class="doc-meta">${meta}</div>` : ''}${doc.body}</article><nav class="doc-toc"><strong>目录</strong>${toc}</nav></div></main>
</body></html>`;
}

function render() {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(path.join(site, 'site.css'), path.join(out, '_site.css'));
  fs.cpSync(path.join(docs, 'assets'), path.join(out, 'assets'), { recursive: true });
  fs.cpSync(path.join(docs, '_mockups'), path.join(out, '_mockups'), { recursive: true });

  const search = visible.map((entity) => {
    const doc = parseMarkdown(entity.source);
    fs.mkdirSync(path.join(out, entity.chapter.dir), { recursive: true });
    fs.writeFileSync(path.join(out, entity.href), pageHtml(entity, doc));
    return { title: doc.meta.title?.[0] || entity.title, cat: entity.chapter.title, href: entity.href, body: doc.searchText };
  });

  const template = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  const replacements = {
    SITE_TITLE: esc(siteConfig.title || '飞冰互联小程序 · 原生重构设计站'),
    STYLES_HREF: '_site.css',
    HOME_STYLES: homeStyles,
    SITE_CLIENT: '<script>window.__SITE_SEARCH__=' + JSON.stringify(search).replace(/</g, '\\u003c') + ';</script>',
    HOME_CONTENT: renderHome({ nav, visible }),
    HOME_HREF: 'index.html',
    AUDIENCE: audience,
    AUDIENCE_LABEL: esc(nav.audienceLabel?.[audience] || '内部'),
    ICON_SEARCH: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 5 5" stroke="currentColor" stroke-width="2"/></svg>',
    ICON_SUN: '<span aria-hidden="true">◐</span>',
    FOOT: esc(nav.home?.foot?.[audience] || ''),
    GENERATED_AT: new Date().toLocaleString('zh-CN', { hour12: false }),
    SEARCH_INDEX_JSON: JSON.stringify(search).replace(/</g, '\\u003c'),
  };
  fs.writeFileSync(path.join(out, 'index.html'), template.replace(/\{\{(\w+)\}\}/g, (_, key) => replacements[key] ?? ''));
}

render();
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  let file = path.join(out, url === '/' ? 'index.html' : url);
  if (!path.resolve(file).startsWith(out)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(out, 'index.html');
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`站点已启动: http://127.0.0.1:${port}/`));
