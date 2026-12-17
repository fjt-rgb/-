/**
 * 企业微信 JSSDK 封装（源 taro-base/utils/wx.ts：qyCheckSession / openEnterpriseChat / selectEnterpriseContact）
 * 先 checkSession，过期则重登；非企微直接提示。只能真机验证。
 */
const { relogin } = require('../../../utils/login');

function qyReady() {
  if (!wx.qy) {
    wx.showToast({ title: '请在企业微信中使用', icon: 'none' });
    return Promise.reject(new Error('not qy'));
  }
  return new Promise((resolve) => {
    wx.qy.checkSession({ success: () => resolve(true), fail: () => resolve(false) });
  }).then((ok) => (ok ? true : relogin()));
}

/**
 * 打开会话：单聊（externalUserIds）/ 打开群（chatId）/ 新建群（groupName + userIds 用 ; 分隔）
 * 成功、失败都 resolve 原始结果（调用方看 errCode：0 成功、-100 群不存在）
 */
function openChat({ groupName = '', externalUserIds = '', userIds = '', chatId = '' }) {
  return qyReady().then(() => new Promise((resolve) => {
    wx.qy.openEnterpriseChat({
      groupName, externalUserIds, userIds, chatId,
      success: (res) => resolve({ errCode: 0, ...res }),
      fail: (res) => resolve(res || { errCode: -1 }),
    });
  }));
}

/** 通讯录多选成员，返回企微 userid 数组 */
function selectUsers(selectedUserIds = [], mode = 'multi') {
  return qyReady().then(() => new Promise((resolve, reject) => {
    wx.qy.selectEnterpriseContact({
      fromDepartmentId: 0, mode, type: ['user'], selectedUserIds,
      success: (res) => {
        const result = res.result || {};
        resolve((result.userList || []).map((u) => u.id));
      },
      fail: reject,
    });
  }));
}

/** 当前会话的外部联系人 / 群（聊天侧边栏入口），拿不到返回 '' */
function curExternal(kind) {
  const api = kind === 'chat' ? 'getCurExternalChat' : 'getCurExternalContact';
  if (!wx.qy || !wx.qy[api]) return Promise.resolve('');
  return qyReady().then(() => new Promise((resolve) => {
    wx.qy[api]({
      success: (res) => resolve(res.userId || res.chatId || ''),
      fail: () => resolve(''),
    });
  })).catch(() => '');
}

module.exports = { qyReady, openChat, selectUsers, curExternal };
