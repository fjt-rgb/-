const { qy } = require('./wx');
const { openPage } = require('./nav');
const { toast } = require('./util');

function isDevTools() {
  const device = wx.getDeviceInfo ? wx.getDeviceInfo() : wx.getSystemInfoSync ? wx.getSystemInfoSync() : {};
  return device.platform === 'devtools';
}

async function pickEnterpriseContacts(options = {}) {
  const { mode = 'multi', selectedUserIds = [], selectedDepartmentIds = [] } = options;
  if (isDevTools()) {
    const type = mode === 'single' ? 'radio' : 'checked';
    const initial = selectedUserIds.filter(Boolean).map((nickName) => ({ nickName }));
    const staff = await openPage(`/pages/subpackage/employee/employee-list/index?type=${type}&view=contacts`, initial).catch(() => {
      toast('打开企业员工列表失败，请重试');
      return null;
    });
    if (!staff) return null;
    return {
      userList: staff.filter((item) => item.nickName).map((item) => ({
        id: item.nickName, name: item.realName || item.name || item.nickName,
      })),
      departmentList: selectedDepartmentIds.map((id) => ({ id })),
      staff,
    };
  }
  if (!wx.qy || typeof wx.qy.selectEnterpriseContact !== 'function') {
    toast('请在企业微信中选择员工');
    return null;
  }
  try {
    const response = await qy.selectEnterpriseContact({
      fromDepartmentId: 0, type: ['user'], ...options, mode, selectedUserIds, selectedDepartmentIds,
    });
    const result = response && (response.result || response);
    if (result && (Array.isArray(result.userList) || Array.isArray(result.departmentList))) return result;
    toast('未获取到通讯录选择结果，请重试');
  } catch (error) {
    if (!/cancel/i.test((error && (error.errMsg || error.message)) || '')) toast('打开企业微信通讯录失败，请重试');
  }
  return null;
}

module.exports = { pickEnterpriseContacts, isDevTools };
