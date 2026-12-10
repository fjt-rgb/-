// 本站的搜索与阅读增强;构建钩子和浏览器共用索引合同,不依赖外部服务。
const normalize = (s) => String(s || '').normalize('NFKC').toLowerCase();
const plain = (s) => String(s || '')
  .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/!\[fig:[^\]]*\]/g, ' ')
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]*>/g, ' ')
  .replace(/\{\{[^}]*\}\}/g, ' ')
  .replace(/[`*#|]/g, ' ')
  .replace(/^:::.*/gm, ' ')
  .replace(/\s+/g, ' ').trim();

export function createSearchEntry({ body = '', toc = [] }) {
  const sections = [{ id: '', heading: '', text: '' }];
  const used = new Set();
  let current = sections[0], fenced = false;
  // 使用渲染器给出的 id,不在客户端重新计算中文标题锚点。
  for (const line of body.split('\n')) {
    if (/^```/.test(line)) { fenced = !fenced; continue; }
    const heading = !fenced && line.match(/^(#{1,6})\s+(.+)$/);
    const target = heading && toc.find((t) => !used.has(t.id) && t.level === heading[1].length
      && t.text === heading[2].replace(/[`*_]/g, ''));
    if (target) {
      used.add(target.id);
      current = { id: target.id, heading: plain(target.text), text: '' };
      sections.push(current);
    } else current.text += line + '\n';
  }
  return { sections: sections.map((s) => ({ ...s, text: plain(s.text) })) };
}

export function searchDocuments(items, query) {
  const terms = [...new Set(normalize(query).trim().split(/\s+/).filter(Boolean))];
  if (!terms.length) return [];
  const hits = [];
  for (const item of items) {
    const title = normalize(item.title), meta = normalize(`${item.title} ${item.cat} ${item.sub || ''}`);
    const sections = item.sections || [];
    const all = `${meta} ${sections.map((s) => `${normalize(s.heading)} ${normalize(s.text)}`).join(' ')}`;
    if (!terms.every((t) => all.includes(t))) continue;
    let best = null, bestScore = -1;
    for (const section of sections) {
      const heading = normalize(section.heading), text = normalize(section.text);
      const score = terms.reduce((n, t) => n + (heading.includes(t) ? 8 : 0) + (text.includes(t) ? 1 : 0), 0);
      if (terms.every((t) => `${meta} ${heading} ${text}`.includes(t)) && score > bestScore) {
        best = section; bestScore = score;
      }
    }
    const text = best?.text || sections.find((s) => terms.some((t) => normalize(s.text).includes(t)))?.text || item.sub || '';
    const positions = terms.map((t) => normalize(text).indexOf(t)).filter((n) => n >= 0);
    const start = Math.max(0, (positions.length ? Math.min(...positions) : 0) - 35);
    const snippet = `${start ? '…' : ''}${text.slice(start, start + 130)}${text.length > start + 130 ? '…' : ''}`;
    const score = (title === normalize(query).trim() ? 1000 : 0)
      + terms.reduce((n, t) => n + (title.includes(t) ? 100 : 0) + (meta.includes(t) ? 20 : 0), 0)
      + Math.max(0, bestScore);
    hits.push({ ...item, section: best, snippet, score });
  }
  return hits.sort((a, b) => b.score - a.score);
}

export function initSite(doc, win) {
  const rootURL = new URL('../', doc.querySelector('script[data-site-client]').src);
  const el = (tag, cls, text) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const live = el('div', 'nd-visually-hidden');
  live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  doc.body.append(live);
  const announce = (text) => { live.textContent = text; };
  const input = doc.getElementById('ug-search-input');
  const results = doc.getElementById('ug-search-results');
  const box = doc.getElementById('ug-search-box');
  const label = '搜索标题与正文';
  input.placeholder = label;
  input.setAttribute('aria-label', label);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', results.id);
  input.setAttribute('aria-expanded', 'false');
  results.setAttribute('role', 'listbox'); results.setAttribute('aria-label', '搜索结果');
  const hint = el('kbd', 'nd-search-key', /Mac|iPhone|iPad/.test(win.navigator.platform) ? '⌘ K' : 'Ctrl K');
  hint.setAttribute('aria-hidden', 'true'); box.append(hint);
  let indexPromise, revision = 0, active = -1, links = [], composing = false;
  const close = () => {
    revision++; results.hidden = true; input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant'); active = -1;
  };
  const open = () => { results.hidden = false; input.setAttribute('aria-expanded', 'true'); };
  const message = (text) => {
    links = []; active = -1; results.replaceChildren(el('div', 'ug-sr-empty', text));
    input.removeAttribute('aria-activedescendant'); open(); announce(text);
  };
  const loadIndex = () => {
    if (!indexPromise) indexPromise = win.fetch(new URL('search-index.json', rootURL))
      .then((r) => { if (!r.ok) throw new Error('search unavailable'); return r.json(); })
      .then((items) => { if (!Array.isArray(items)) throw new Error('invalid index'); return items; })
      .catch((error) => { indexPromise = null; throw error; });
    return indexPromise;
  };
  function highlight(node, text, query) {
    const terms = query.trim().split(/\s+/).filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const parts = String(text).split(new RegExp(`(${terms.join('|')})`, 'gi'));
    for (let i = 0; i < parts.length; i++) node.append(i % 2 ? el('mark', '', parts[i]) : doc.createTextNode(parts[i]));
  }
  async function update() {
    const query = input.value.trim(), token = ++revision;
    if (!query) { close(); return; }
    if (!indexPromise) message('正在搜索…');
    try {
      const items = await loadIndex();
      if (token !== revision || input.value.trim() !== query) return;
      const hits = searchDocuments(items, query);
      if (!hits.length) { message('没有找到相关页面。试试更短的关键词，或按章节浏览。'); return; }
      links = []; active = -1; input.removeAttribute('aria-activedescendant');
      results.replaceChildren(el('div', 'nd-search-count', `找到 ${hits.length} 页${hits.length > 12 ? '，显示前 12 页' : ''}`));
      for (const [i, hit] of hits.slice(0, 12).entries()) {
        const link = el('a', 'ug-sr-item');
        const url = new URL(hit.href, rootURL);
        if (hit.section?.id) url.hash = hit.section.id;
        link.href = url.href; link.id = `nd-result-${i}`;
        link.setAttribute('role', 'option'); link.setAttribute('aria-selected', 'false');
        const title = el('span', 'ug-sr-title'); highlight(title, hit.title, query);
        const path = el('span', 'ug-sr-cat', `${hit.cat}${hit.section?.heading ? ` / ${hit.section.heading}` : ''}`);
        const snippet = el('span', 'nd-search-snippet'); highlight(snippet, hit.snippet, query);
        link.append(title, path, snippet); results.append(link); links.push(link);
      }
      open(); announce(`找到 ${hits.length} 页。按上下方向键选择，回车打开。`);
    } catch {
      if (token !== revision) return;
      message('搜索暂时不可用。请重试，或按章节浏览。');
      const retry = el('button', 'ug-btn nd-search-retry', '重试搜索'); retry.type = 'button';
      retry.addEventListener('click', () => { if (doc.activeElement === input) update(); else input.focus(); }); results.append(retry);
    }
  }
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; update(); });
  input.addEventListener('input', (event) => { if (!composing && !event.isComposing) update(); });
  input.addEventListener('focus', () => { if (input.value.trim()) update(); });
  input.addEventListener('keydown', (event) => {
    if (composing || event.isComposing) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (results.hidden) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!links.length) return;
      event.preventDefault();
      active = (active + (event.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + links.length) % links.length;
      links.forEach((link, i) => link.setAttribute('aria-selected', String(i === active)));
      input.setAttribute('aria-activedescendant', links[active].id);
      links[active].scrollIntoView?.({ block: 'nearest' });
    } else if (event.key === 'Enter' && links.length) {
      event.preventDefault(); links[Math.max(0, active)].click();
    }
  });
  box.addEventListener('focusout', (event) => { if (!box.contains(event.relatedTarget)) close(); });
  // 重试会替换当前按钮,composedPath 保留点击起点,不把它误判为框外点击。
  doc.addEventListener('click', (event) => { if (!event.composedPath().includes(box)) close(); });
  doc.addEventListener('keydown', (event) => {
    const editable = event.target.closest?.('input,textarea,select,[contenteditable="true"]');
    if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')
      || (event.key === '/' && !editable && !event.metaKey && !event.ctrlKey && !event.altKey)) {
      event.preventDefault(); input.focus(); input.select();
    }
  });

  const sidebar = doc.getElementById('ug-sidebar');
  sidebar?.setAttribute('aria-label', '站点目录');
  sidebar?.querySelector('a.current')?.setAttribute('aria-current', 'page');
  const toc = doc.getElementById('ug-toc');
  const tocLinks = [...(toc?.querySelectorAll('a[href^="#"]') || [])];
  const details = [];
  function addDirectory(title, id, node, cls) {
    const panel = el('details', `nd-directory ${cls}`);
    panel.id = id;
    panel.append(el('summary', '', title), node); details.push(panel); return panel;
  }
  if (sidebar) {
    // 只在窄屏克隆站点目录;复用现有折叠事件,不创建第二份导航真源。
    const mobileNav = sidebar.cloneNode(true); mobileNav.removeAttribute('id'); mobileNav.className = 'nd-mobile-nav';
    mobileNav.addEventListener('click', (event) => {
      const toggle = event.target.closest('.ug-sc-toggle');
      if (toggle) {
        const section = toggle.parentElement, on = !section.classList.contains('open');
        section.classList.toggle('open', on); toggle.setAttribute('aria-expanded', String(on));
      }
    });
    const toolbar = el('nav', 'nd-reading-tools'); toolbar.setAttribute('aria-label', '阅读导航');
    toolbar.append(addDirectory('站点目录', 'nd-site-directory', mobileNav, 'nd-site-directory'));
    if (tocLinks.length) {
      const localToc = el('nav', 'nd-page-toc'); localToc.setAttribute('aria-label', '本页目录');
      for (const link of tocLinks) localToc.append(link.cloneNode(true));
      toolbar.append(addDirectory('本页目录', 'nd-page-directory', localToc, 'nd-page-directory'));
    }
    doc.getElementById('ug-main').prepend(toolbar);
  }
  details.forEach((panel) => {
    panel.addEventListener('toggle', () => {
      if (panel.open) details.forEach((other) => { if (other !== panel) other.open = false; });
    });
    panel.addEventListener('click', (event) => {
      if (event.target.closest('a')) { panel.open = false; panel.querySelector('summary').focus(); }
    });
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { panel.open = false; panel.querySelector('summary').focus(); }
    });
  });
  doc.addEventListener('click', (event) => details.forEach((panel) => { if (!panel.contains(event.target)) panel.open = false; }));

  const headings = tocLinks.map((link) => doc.getElementById(decodeURIComponent(link.hash.slice(1)))).filter(Boolean);
  const allTocLinks = [...doc.querySelectorAll('#ug-toc a, .nd-page-toc a')];
  let scheduled = false;
  function trackSection() {
    scheduled = false;
    let current = headings[0];
    for (const heading of headings) { if (heading.getBoundingClientRect().top <= 130) current = heading; }
    allTocLinks.forEach((link) => {
      if (current && decodeURIComponent(link.hash.slice(1)) === current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleTrack() { if (!scheduled) { scheduled = true; win.requestAnimationFrame(trackSection); } }
  if (headings.length) {
    win.addEventListener('scroll', scheduleTrack, { passive: true });
    win.addEventListener('resize', scheduleTrack); trackSection();
    for (const heading of headings) {
      const title = heading.textContent;
      const copy = el('button', 'nd-heading-link', '复制链接'); copy.type = 'button';
      copy.setAttribute('aria-label', `复制“${title}”的章节链接`);
      copy.addEventListener('click', async () => {
        const url = new URL(win.location.href); url.hash = heading.id;
        try {
          await win.navigator.clipboard.writeText(url.href);
          copy.textContent = '已复制'; announce('章节链接已复制。');
          win.setTimeout(() => { copy.textContent = '复制链接'; }, 1800);
        } catch {
          win.location.hash = heading.id;
          announce('未能复制。已定位到本节，请复制浏览器地址。');
          copy.textContent = '请复制地址栏';
          win.setTimeout(() => { copy.textContent = '复制链接'; }, 3000);
        }
      });
      heading.append(copy);
    }
  }
}

if (typeof document !== 'undefined') initSite(document, window);
