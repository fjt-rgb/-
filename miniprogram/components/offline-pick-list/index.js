/**
 * 行单选（合并 subpages/ip/ip-select-list、ip-template-group-list、subpages/equipment/group-select-list）
 * properties: kind=pushApp|placeGroup|templateGroup|deviceType|deviceGroup · selected 当前 id
 * events: pick {row:{id,name,icon,raw?,clear?}}；clear=true 表示「不选择」
 */
const { PICKS } = require('../offline-group/kinds');

Component({
  properties: { kind: String, selected: { type: String, optionalTypes: [Number], value: '' } },
  data: { rows: [], state: 'loading' },
  lifetimes: { attached() { this.load(); } },
  methods: {
    async load() {
      const p = PICKS[this.data.kind];
      if (!p) { this.setData({ state: 'error' }); return; }
      this.setData({ state: 'loading' });
      try {
        const rows = await p.rows();
        this.setData({ rows, state: rows.length ? 'ready' : 'empty' });
      } catch (e) { this.setData({ state: 'error' }); }
    },
    onPick(e) { this.triggerEvent('pick', { row: this.data.rows[e.currentTarget.dataset.i] }); },
  },
});
