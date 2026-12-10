/**
 * 巡检记录详情（原 subpages/equipment/equipment-inspection-info）
 * 重构：状态按 normal / abnormity 判（原误判 adnormity，异常显示正常）；执行人读 creator.name；显示备注
 */
const equip = require('../../../services/equip');
const { go } = require('../../../utils/nav');
const { formatDate } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const { statusText, isBad, json } = require('../utils');

Page({
  data: { state: 'loading', r: null, qy: isQy(), corpid: '' },
  onLoad(q) { this.id = q.id; this.setData({ corpid: getSellerIdSync() || '' }); this.load(); },
  async load() {
    this.setData({ state: 'loading' });
    try {
      const { data } = await equip.inspections.get(this.id, { silent: true });
      if (!data) { this.setData({ state: 'missing' }); return; }
      const m = data.metadata || {};
      this.setData({
        state: 'ready',
        r: {
          who: (data.creator && data.creator.name) || '',
          time: formatDate(data.createdTime, 'YYYY-MM-DD HH:mm:ss'),
          device: (data.device && data.device.name) || '',
          deviceId: (data.device && (data.device.eid || data.device.id)) || '',
          bad: isBad(data.status),
          text: statusText(data.status),
          items: json(m.additionalProp1, []) || [],
          remark: m.remark || '',
        },
      });
    } catch (e) { this.setData({ state: 'error', err: '加载失败，请稍后重试' }); }
  },
  onDevice() { if (this.data.r.deviceId) go(`/subpages/equipment/equipment-info/index?id=${this.data.r.deviceId}`); },
});
