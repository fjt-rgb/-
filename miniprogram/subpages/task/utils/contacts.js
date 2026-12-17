/** 企微通讯录选人（原 taro-base/utils/wx selectEnterpriseContact）→ [{id, name, metadata:{}}]；取消返回 null */
const { pickEnterpriseContacts } = require('../../../utils/enterprise-contacts');

async function pickContacts(selectedIds = []) {
  const result = await pickEnterpriseContacts({ fromDepartmentId: -1, selectedUserIds: selectedIds });
  return result && (result.userList || []).map((u) => ({ id: u.id, name: u.name || u.id, metadata: {} }));
}

module.exports = { pickContacts };
