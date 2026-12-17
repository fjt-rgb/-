/**
 * 请求层（docs/design/00-app/app-architecture.md 第二节「请求层」）
 * - 自动等登录、带 token 与群入口头、替换 {sellerId}
 * - 成功 = HTTP 2xx 且 code ∈ {0, 200, 空}，resolve 响应体
 * - 失败统一 reject { statusCode, code, message }，默认提示一次；silent:true 由调用方自理
 * - 401 重登后重放一次；timeout 重放一次；1023 提示企业未安装
 */
const { DOMAIN } = require('../config/index');
const KEYS = require('./storage-keys');
const codeMap = require('./code-map');
const { isQy } = require('./env');
const { getGroupEnterInfo } = require('./wx');

const ok = (res) => res.statusCode >= 200 && res.statusCode < 300
  && (res.data == null || typeof res.data !== 'object' || res.data.code === 0 || res.data.code === 200 || res.data.code == null);

function message(err) {
  const code = err && err.code;
  return (code != null && codeMap[String(code)]) || (err && err.message) || '请求失败';
}

function notify(err) {
  if (err.code === 1023 || err.statusCode === 1023) {
    wx.showModal({ title: '提示', content: '企业尚未安装或授权飞冰互联，请联系企业管理员', showCancel: false, confirmText: '知道了' });
    return;
  }
  const msg = message(err);
  if (msg.length > 14) wx.showModal({ title: '提示', content: msg, showCancel: false, confirmText: '知道了' });
  else wx.showToast({ title: msg, icon: 'none' });
}

function raw(options) {
  return new Promise((resolve, reject) => {
    wx.request({
      ...options,
      success: resolve,
      fail: (e) => reject({ statusCode: 0, code: null, message: /timeout/.test(e.errMsg || '') ? 'timeout' : '网络异常，请稍后重试' }),
    });
  });
}

async function buildHeader(url) {
  let token = wx.getStorageSync(isQy() ? KEYS.QW_TOKEN : KEYS.WX_TOKEN);
  if (/pay|order/.test(url)) token = wx.getStorageSync(KEYS.WX_TOKEN);
  const group = await getGroupEnterInfo();
  const header = {
    'X-Group-Encrypted': (group && group.encryptedData) || '',
    'X-Group-Iv': (group && group.iv) || '',
  };
  if (!(url.includes('/login') && !url.includes('scene=bind'))) header.Authorization = `bearer ${token}`;
  return header;
}

/**
 * 并发去重：同一时刻发出的相同 GET（地址、参数、请求头和请求设置一致）只走一次网络。
 * 首个调用方拿原响应体，其余拿深拷贝（与各自请求一样互不影响）；请求结束即移除，不做缓存。
 */
const inflight = new Map();
function dedupeKey(params) {
  if (params.method && String(params.method).toUpperCase() !== 'GET') return null;
  try {
    return JSON.stringify([params.url, params.data || null, params.header || null, !!params.silent,
      !!params.inLogin, params.timeout || 0, params.retryOnTimeout !== false]);
  } catch (e) { return null; }
}
const clone = (v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);

/**
 * @param {{url:string, method?:string, data?:object, silent?:boolean, header?:object, inLogin?:boolean, retryOnTimeout?:boolean}} params
 *   inLogin：登录流程内部请求，不等待登录（避免自锁）
 *   retryOnTimeout：传 false 禁止超时自动重放
 * @returns {Promise<any>} 响应体（含 data / total 等）
 */
function request(params, attempt = 0) {
  const key = attempt === 0 ? dedupeKey(params) : null;
  if (!key) return send(params, attempt);
  const hit = inflight.get(key);
  if (hit) return hit.then(clone);
  const p = send(params, attempt);
  inflight.set(key, p);
  const done = () => { if (inflight.get(key) === p) inflight.delete(key); };
  p.then(done, done);
  return p;
}

async function send(params, attempt = 0) {
  const login = require('./login');
  let url = params.url;
  const canRelogin = !url.includes('/login') && !params.inLogin;
  const session = canRelogin ? await login.ensureLogin() : null;
  if (url.includes('{sellerId}')) {
    const sellerId = (params.data && params.data.sellerId) || login.getSellerIdSync();
    if (!sellerId) return Promise.reject({ statusCode: 0, code: null, message: '未获取到企业信息' });
    url = url.replace('{sellerId}', sellerId);
  }
  // 路径参数缺失（页面无 id 打开等）：不发请求，交给页面显示空 / 错误态，避免把后端原话弹给用户
  if (/\/(undefined|null|NaN)(?=[/?#]|$)/.test(url.split('?')[0])) {
    return Promise.reject({ statusCode: 0, code: null, message: '参数缺失', missingParam: true });
  }
  if (!/^https?:/.test(url)) url = DOMAIN + url;
  const header = { ...(await buildHeader(url)), ...(params.header || {}) };
  const started = Date.now();
  let res;
  try {
    res = await raw({ url, method: params.method || 'GET', data: params.data, header, timeout: params.timeout || 20000 });
  } catch (e) {
    if (e.message === 'timeout' && params.retryOnTimeout !== false && attempt < 1) return request(params, attempt + 1);
    if (!params.silent) notify(e);
    throw e;
  }
  if (wx.reportEvent) {
    try {
      wx.reportEvent('wxdata_perf_monitor', {
        wxdata_perf_monitor_id: params.url,
        wxdata_perf_monitor_level: 0,
        wxdata_perf_error_code: ok(res) ? 0 : res.statusCode,
        wxdata_perf_error_msg: ok(res) ? 'ok' : (res.data && res.data.message) || '',
        wxdata_perf_cost_time: Date.now() - started,
      });
    } catch (e) { /* 埋点失败不影响业务 */ }
  }
  if (ok(res)) return res.data;
  const err = {
    statusCode: res.statusCode,
    code: res.data && res.data.code,
    message: (res.data && res.data.message) || '',
  };
  if (res.statusCode === 401 && attempt < 1 && canRelogin) {
    if (await login.relogin(session)) return request(params, attempt + 1);
  }
  if (res.statusCode === 401) err.message = '登录失效，请重新进入';
  if (!params.silent) notify(err);
  throw err;
}

/**
 * REST 服务工厂（对应原 ServiceBase）
 * @param {string} base 例如 '/sc/v1/sellers/{sellerId}/shops'
 */
function createService(base) {
  return {
    url: base,
    get: (data = {}, opt = {}) => request({ url: `${base}/${data.id}`, data: omitId(data), ...opt }),
    post: (data = {}, opt = {}) => request({ url: base, method: 'POST', data, ...opt }),
    put: (data = {}, opt = {}) => request({ url: `${base}/${data.id}`, method: 'PUT', data, ...opt }),
    delete: (data = {}, opt = {}) => request({ url: `${base}/${data.id}`, method: 'DELETE', data, ...opt }),
    trash: (data = {}, opt = {}) => request({ url: `${base}/${data.id}/trash`, method: 'PUT', data, ...opt }),
    getList: (data = {}, opt = {}) => request({ url: base, data, ...opt }),
    /** 分页拉全量（每页 100，并发拉剩余页） */
    async getAll(data = {}, opt = {}) {
      const pageSize = data.pageSize || 100;
      const first = await request({ url: base, data: { ...data, pageNum: 1, pageSize }, ...opt });
      const pages = Math.ceil((first.total || 0) / pageSize);
      const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) },
        (_, i) => request({ url: base, data: { ...data, pageNum: i + 2, pageSize }, ...opt })));
      return { code: 0, total: first.total, data: [first, ...rest].flatMap((r) => r.data || []) };
    },
    /** 子路径：svc.sub('/stat') → `${base}/stat` */
    at: (path, data, opt = {}) => request({ url: `${base}${path}`, data, ...opt }),
  };
}

function omitId(data) {
  const { id, ...rest } = data;
  return rest;
}

module.exports = { request, createService, message };
