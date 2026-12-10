/** 企微通讯录选人（原 taro-base/utils/wx selectEnterpriseContact）→ [{id, name, metadata:{}}]；取消返回 null */
const { qy } = require('../../../utils/wx');
const { isQy } = require('../../../utils/env');
const { toast } = require('../../../utils/util');

async function pickContacts(selectedIds = []) {
  if (!isQy()) { toast('请在企业微信中使用'); return null; }
  try {
    const res = await qy.selectEnterpriseContact({ fromDepartmentId: -1, mode: 'multi', type: ['user'], selectedUserIds: selectedIds });
    const list = (res && ((res.result && res.result.userList) || res.userList)) || [];
    return list.map((u) => ({ id: u.id, name: u.name, metadata: {} }));
  } catch (e) { return null; }
}

module.exports = { pickContacts };
