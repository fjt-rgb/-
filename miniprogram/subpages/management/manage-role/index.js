/**
 * 设置管理员（原 subpages/management/manage-role，A4 并入老版 roles-list / roles-type-list）
 * 界面同老版：每个职位一张卡，上排成员头像格 + 虚线「+」，下排「配置X  N人 ›」，末张「更多管理权限设置」。
 * 老版只有写死 0 人的「配置超级管理员」；现按三种内置职位取真实成员（前 PREVIEW 位）与人数，点进职位成员页增删。
 * 「更多管理权限设置」进安全中心 › 角色列表。不再发原页面那些不展示的任务 / 计划 / footprints 请求。
 */
const ent = require('../../../services/ent');
const { go } = require('../../../utils/nav');
const { getSellerId } = require('../../../utils/seller');

const PREVIEW = 9;

Page({
  data: { corpid: '', positions: ent.POSITIONS.map((p) => ({ type: p.type, title: p.title, icon: p.icon, count: '', staffs: [] })) },
  async onLoad() {
    if (!(await ent.guardAdmin())) return;
    getSellerId().then((corpid) => this.setData({ corpid })).catch(() => {});
    this.load();
  },
  onPullDownRefresh() { this.load(); },
  async load() {
    const rows = await Promise.all(ent.POSITIONS.map((p) => ent.listPositionStaffs({ position: p.type, pageNum: 1, pageSize: PREVIEW })
      .catch(() => null)));
    const patch = {};
    rows.forEach((r, i) => {
      // 失败显示「—」，不编造人数
      patch[`positions[${i}].count`] = r ? (r.total || 0) : '—';
      patch[`positions[${i}].staffs`] = r ? (r.data || []).map((s) => ({ id: s.id, nickName: s.nickName, avatar: s.avatar || '' })) : [];
    });
    this.setData(patch);
    wx.stopPullDownRefresh();
  },
  onPosition(e) {
    const p = this.data.positions[Number(e.currentTarget.dataset.i)];
    const pages = getCurrentPages();
    (pages.length >= 9 ? wx.redirectTo : wx.navigateTo)({
      url: `/subpages/management/role-staff/index?position=${p.type}`,
      events: { changed: () => this.load() },
    });
  },
  toRoles() { go('/pages/subpackage/safety-center/role-list/index'); },
});
