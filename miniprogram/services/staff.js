/**
 * 员工档案（企业微信同步）：按企微 userid 取可读姓名与头像
 * 用途：门店 / 门店号 / 素材等页面的「客服 · 负责人」展示兜底
 * 背景：姓名与头像属企微隐私字段，开放数据组件 ww-open-data 只在企业微信运行时渲染，
 *      开发者工具里恒为空；这里从员工档案接口取同名同源的值，两处显示一致。
 */
const { createService } = require('../utils/request');
const { SC_API } = require('./api');

const staffs = createService(SC_API.staffs);

/**
 * 按企微 userid 批量取员工档案
 * @param {string[]} wxUserids 企微 userid 列表
 * @returns {Promise<Object>} { [wxUserid]: { name, avatar } }
 */
async function profiles(wxUserids) {
  const ids = Array.from(new Set((wxUserids || []).filter(Boolean)));
  if (!ids.length) return {};
  const { data } = await staffs.getList({ wxUserids: ids.join(','), pageNum: 1, pageSize: 500 }, { silent: true });
  const map = {};
  (data || []).forEach((s) => {
    if (!s || !s.nickName) return;
    const p = map[s.nickName];
    // 同名多条档案（如离职重建）：优先在职（status=ON）且带头像的记录
    if (p && ((p.avatar && (!s.avatar || p.status === 'ON')) || (p.status === 'ON' && s.status !== 'ON'))) return;
    map[s.nickName] = { name: s.realName || s.name || '', avatar: s.avatar || '', status: s.status || '' };
  });
  return map;
}

module.exports = { profiles };
