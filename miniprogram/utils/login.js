/**
 * 登录与身份链：wx.login → wx.qy.login → 员工档案（职位）→ 职位配置（appletCustom）
 * login() 为单例：并发调用共用同一个 Promise；失败后置空可重试。
 */
const { APPID, SUITEID } = require('../config/index');
const KEYS = require('./storage-keys');
const { isQy } = require('./env');
const wxApi = require('./wx');

let loginPromise = null;
let reloginPromise = null;
let session = null; // { account, user, staff }

function req(params) {
  return require('./request').request({ ...params, silent: true, inLogin: true });
}

async function wxLogin() {
  const { code } = await wxApi.wxLogin();
  const res = await req({ url: '/uc/v1/auth/login/wx-miniapp', method: 'POST', data: { jsCode: code, appId: APPID, toC: true } });
  wx.setStorageSync(KEYS.WX_TOKEN, res.data.accessToken);
  wx.setStorageSync(KEYS.USER, { ...res.data.user, wxUser: res.data.wxUser });
  return res.data;
}

/** 企业微信登录接口（只依赖 qy.login 的 code，与微信登录互不依赖） */
async function qwAuth() {
  const { code } = await wxApi.qy.login();
  return req({ url: '/sc/v1/user/login/wx-cp/miniapp', method: 'POST', data: { authCode: code, suiteId: SUITEID } });
}

function qwLogin(wxResult, res) {
  const account = {
    ...res.data.account,
    user: { ...(res.data.account && res.data.account.user), wxUser: wxResult && wxResult.wxUser, metadata: wxResult && wxResult.metadata },
  };
  wx.setStorageSync(KEYS.QW_TOKEN, res.data.accessToken);
  wx.setStorageSync(KEYS.ACCOUNT, account);
  return account;
}

async function loadStaff(account) {
  const openId = (account.user && account.user.wx && account.user.wx.openId) || account.openId;
  const sellerId = account.seller && account.seller.id;
  if (!openId || !sellerId) return null;
  const list = await req({ url: `/sc/v1/sellers/${sellerId}/staffs`, data: { wxUserids: openId, status: 'ON', wxCpStatus: 1, pageNum: 1, pageSize: 1 } });
  const staff = list && list.data && list.data[0];
  let custom = { custom: false, conectCheck: [] };
  if (staff && staff.staffPosition && staff.staffPosition.id) {
    try {
      const pos = await req({ url: `/sc/v1/sellers/${sellerId}/positions/${staff.staffPosition.id}` });
      const inter = JSON.parse((pos.data && pos.data.metadata && pos.data.metadata.appletInter) || '{}');
      const check = inter.conectCheckInter || [];
      custom = { custom: check.length > 0, conectCheck: check };
    } catch (e) {
      if (e.statusCode === 401) throw e;
      // 无职位配置时使用默认值
    }
  }
  wx.setStorageSync(KEYS.APPLET_CUSTOM, custom);
  return staff || null;
}

async function doLogin() {
  if (!isQy()) {
    const wxResult = await wxLogin();
    const user = wxResult.user && { ...wxResult.user, wxUser: wxResult.wxUser || wxResult.user.wxUser };
    session = { account: null, user, staff: null };
    return session;
  }
  // 微信登录与企业微信登录并行（原为先后两段网络往返）；结果合并方式不变
  const qw = qwAuth();
  qw.catch(() => {}); // 微信登录先失败时避免未处理的拒绝
  const wxResult = await wxLogin();
  const account = qwLogin(wxResult, await qw);
  const staff = await loadStaff(account);
  session = { account, user: account.user, staff };
  return session;
}

/** 登录（单例）；返回 { account, user, staff } */
function login() {
  if (!loginPromise) {
    loginPromise = doLogin().catch((e) => { loginPromise = null; throw e; });
  }
  return loginPromise;
}

/** 请求层用：等登录完成（失败也放行，由接口自身报错） */
function ensureLogin() {
  return login().catch(() => null);
}

/** 401：清 token 重登 */
function relogin(expiredSession = session) {
  if (reloginPromise) return reloginPromise;
  // 旧请求迟到的 401 可以直接复用已经更新的会话。
  if (session && expiredSession !== session) return loginPromise;
  wx.removeStorageSync(KEYS.QW_TOKEN);
  wx.removeStorageSync(KEYS.WX_TOKEN);
  loginPromise = null;
  session = null;
  reloginPromise = ensureLogin().finally(() => { reloginPromise = null; });
  return reloginPromise;
}

function getSellerIdSync() {
  const account = wx.getStorageSync(KEYS.ACCOUNT);
  return (account && account.seller && account.seller.id) || '';
}

module.exports = { login, ensureLogin, relogin, getSellerIdSync, getSession: () => session };
