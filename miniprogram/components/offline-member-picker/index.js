/**
 * 选择成员加入分组（合并 subpages/ip/ip-group-select-list 与 subpages/equipment/equipment-select-list）
 * 逐条「加门店号 / 加设备」直接写入；「已添加」点开动作单可移出。每次变更触发 change，由壳页经 eventChannel 发 memberChange
 * 修正：原「加入」只 PUT 原对象不改分组（加不进去）；现写入当前分组
 */
const pagedList = require('../../behaviors/paged-list');
const { KINDS } = require('../offline-group/kinds');
const { toast } = require('../../utils/util');
const { isQy } = require('../../utils/env');
const { getSellerIdSync } = require('../../utils/login');

Component({
  behaviors: [pagedList],
  properties: { kind: { type: String, value: 'place' }, pid: String, name: String },
  data: { label: '', cards: [], added: {}, keyword: '', busyId: '', qy: isQy(), corpid: '' },
  lifetimes: {
    attached() {
      this.k = KINDS[this.data.kind] || KINDS.place;
      this.pageSize = 20;
      this.setData({ label: this.k.label, corpid: getSellerIdSync() || '' });
      this.reload();
    },
  },
  methods: {
    async fetchPage({ pageNum, pageSize }) {
      const res = await this.k.members({ keyword: this.data.keyword, pageNum, pageSize });
      const rows = res.data || [];
      this.rows = pageNum === 1 ? rows : (this.rows || []).concat(rows);
      const added = pageNum === 1 ? {} : { ...this.data.added };
      rows.forEach((r) => { added[r.id] = this.k.inGroup(r, this.data.pid); });
      this.setData({ cards: this.rows.map(this.k.card), added });
      return res;
    },
    onSearch(e) { this.setData({ keyword: e.detail.value || '' }); this.reload(); },
    async onToggle(e) {
      const i = e.currentTarget.dataset.i;
      const row = this.rows[i];
      if (!row || this.data.busyId) return;
      if (this.data.added[row.id]) {
        const r = await new Promise((resolve) => wx.showActionSheet({
          alertText: `移除后，该${this.k.label}将不会展示`,
          itemList: [`移除${this.k.label}`],
          itemColor: '#ff4d4f',
          success: () => resolve(true),
          fail: () => resolve(false),
        }));
        if (!r) return;
        await this.write(row, false);
      } else {
        await this.write(row, true);
      }
    },
    async write(row, join) {
      this.setData({ busyId: row.id });
      try {
        const g = { id: this.data.pid, name: this.data.name };
        await (join ? this.k.join(row, g) : this.k.leave(row));
        const idx = this.rows.indexOf(row);
        const next = join ? { ...row, catalog: g, catalogs: [g] } : { ...row, catalog: { id: 'default', name: '默认分组' }, catalogs: [{ id: 'default', name: '默认分组' }] };
        this.rows[idx] = next;
        this.setData({ [`added.${row.id}`]: join });
        toast(join ? '添加成功' : '移除成功');
        this.triggerEvent('change', { id: row.id, join });
      } catch (e) {
        toast((e && e.message) || '操作失败');
      }
      this.setData({ busyId: '' });
    },
    onCard(e) { wx.navigateTo({ url: this.k.detailUrl(this.rows[e.currentTarget.dataset.i]) }); },
  },
});
