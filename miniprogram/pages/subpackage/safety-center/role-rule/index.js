/**
 * 角色管理 / 成员权限管理（原 safety-center/role-rule）：店长、加盟商两条角色规则说明
 * 不再发原页面的多组统计请求（结果从未展示）。
 */
const { ROLE_RULES } = require('../config');
const { guardAdmin } = require('../../../../services/ent');
const { go } = require('../../../../utils/nav');

Page({
  data: { rules: ROLE_RULES },
  onLoad() { guardAdmin(); },
  onRule(e) {
    const r = this.data.rules[Number(e.currentTarget.dataset.i)];
    go(`/pages/subpackage/safety-center/rule-list/index?role=${encodeURIComponent(r.title)}`);
  },
});
