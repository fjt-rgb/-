/** 通用小工具 */
const toast = (title, icon = 'none') => wx.showToast({ title: String(title), icon });

function confirm(content, title = '提示') {
  return new Promise((resolve) => wx.showModal({ title, content, success: (r) => resolve(!!r.confirm) }));
}

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
function toDate(value) {
  if (typeof value !== 'string') return new Date(value);
  const text = value.trim();
  if (/^\d{4}-\d{2}-\d{2}T/i.test(text)) return new Date(text);
  return new Date(text.replace(/^(\d{4})-(\d{1,2})-(\d{1,2})/, '$1/$2/$3'));
}
/** formatDate(Date|number|string, 'YYYY-MM-DD HH:mm') */
function formatDate(v, fmt = 'YYYY-MM-DD') {
  if (!v) return '';
  const d = v instanceof Date ? v : toDate(v);
  if (Number.isNaN(d.getTime())) return '';
  return fmt.replace('YYYY', d.getFullYear()).replace('MM', pad(d.getMonth() + 1)).replace('DD', pad(d.getDate()))
    .replace('HH', pad(d.getHours())).replace('mm', pad(d.getMinutes())).replace('ss', pad(d.getSeconds()));
}

/** 最近 n 天的日期数组（含今天往前，默认截至昨天） */
function lastDays(n, endOffset = 1) {
  const out = [];
  const end = Date.now() - endOffset * 864e5;
  for (let i = n - 1; i >= 0; i -= 1) out.push(formatDate(end - i * 864e5, 'MM-DD'));
  return out;
}

function debounce(fn, wait = 300) {
  let t;
  return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), wait); };
}

/** 富文本转纯文本：去标签、还原常见实体、合并空白（列表摘要 / 表单回显用） */
function stripHtml(html) {
  if (!html) return '';
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
}

module.exports = { toast, confirm, formatDate, toDate, lastDays, debounce, pad, stripHtml };
