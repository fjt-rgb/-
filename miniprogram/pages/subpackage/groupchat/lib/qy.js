/** 企微通讯录选人（本分包用；先 checkSession，过期重登） */
const { relogin } = require('../../../../utils/login');

function selectUsers(selectedUserIds = []) {
  if (!wx.qy) { wx.showToast({ title: '请在企业微信中使用', icon: 'none' }); return Promise.reject(new Error('not qy')); }
  return new Promise((resolve) => { wx.qy.checkSession({ success: () => resolve(true), fail: () => resolve(false) }); })
    .then((ok) => (ok ? true : relogin()))
    .then(() => new Promise((resolve, reject) => {
      wx.qy.selectEnterpriseContact({
        fromDepartmentId: 0, mode: 'multi', type: ['user'], selectedUserIds,
        success: (res) => resolve(((res.result || {}).userList || []).map((u) => u.id)),
        fail: reject,
      });
    }));
}

module.exports = { selectUsers };
