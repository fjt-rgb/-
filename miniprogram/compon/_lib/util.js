/** compon 分包内共用的小工具 */

/** 字符串才 parse；对象原样返回；失败给默认值 */
function parseJSON(v, def = {}) {
  if (v == null || v === '') return def;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return def; }
}

/** url 追加查询参数（自动判断 ? / &） */
function withQuery(url, params) {
  const qs = Object.keys(params).filter((k) => params[k] !== undefined && params[k] !== '')
    .map((k) => `${k}=${encodeURIComponent(params[k])}`).join('&');
  if (!qs) return url;
  return url + (url.includes('?') ? '&' : '?') + qs;
}

/** 类型（content）的图标：body.logo，缺省标签图标 */
const DEFAULT_TYPE_ICON = 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg';
function typeLogo(item) {
  return (parseJSON(item && item.body).logo) || DEFAULT_TYPE_ICON;
}

/** picker 回传兼容：数组，或门店 picker 的 {items} */
function pickedItems(picked) {
  if (Array.isArray(picked)) return picked;
  if (picked && Array.isArray(picked.items)) return picked.items;
  if (picked && Array.isArray(picked.list)) return picked.list;
  return [];
}

module.exports = { parseJSON, withQuery, typeLogo, pickedItems, DEFAULT_TYPE_ICON };
