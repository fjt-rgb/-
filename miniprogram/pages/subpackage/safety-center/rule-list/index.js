/**
 * 设置管理规则 / 角色成员（原 safety-center/rule-list?role=）
 * 界面同老版：虚线 + / − 格、配置超级管理员、角色名称、删除；角色名取 role 参数。
 * 重构：原空函数按钮统一弹「开发中」；原写死的「0人」改「—」；页尾加说明。
 */
const { guardAdmin, notice } = require('../../../../services/ent');

Page({
  data: { role: '' },
  onLoad(q) {
    guardAdmin();
    this.setData({ role: decodeURIComponent(q.role || '店长') });
  },
  onDev() { notice(); },
});
