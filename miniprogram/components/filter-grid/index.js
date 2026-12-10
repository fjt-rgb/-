/**
 * 筛选类型 + 分组格子（复刻原 areaCard：EchartsOptions type=tags「筛选类型」+ taro-base CustomGridChecked）
 * properties:
 *   title       标题，默认「筛选类型」
 *   tabs        维度名，如 ['分组'] 或 ['分组', '状态']；current 当前维度下标
 *   items       当前维度的选项 [{label, value, sub?}]，sub 为可选第二行（如数量）
 *   value       当前选中的 value（再点一次取消选中）；multiple 时为数组
 *   multiple    多选：点击切换该项，change {value: 数组, items}
 *   columns     列数，默认 3
 *   collapse    折叠行数，默认 3（0 不折叠）：超过时只显示前 N 行 +「展开 ∨ / 收起 ∧」；选中项在折叠区时自动展开
 * events: tab {index} · change {value, item}（取消选中时 value 为 ''、item 为 null）
 */
Component({
  properties: {
    title: { type: String, value: '筛选类型' },
    tabs: { type: Array, value: ['分组'] },
    current: { type: Number, value: 0 },
    items: { type: Array, value: [] },
    value: { type: null, value: '' },
    columns: { type: Number, value: 3 },
    multiple: Boolean,
    collapse: { type: Number, value: 3 },
  },
  data: { rows: [], shown: [], foldable: false, expanded: false },
  observers: {
    'items, columns, value, multiple, collapse': function (items, columns, value, multiple, collapse) {
      const n = columns || 3;
      // 空值（''/null/undefined）表示未选，不能去匹配 value 同为空的项
      const empty = (v) => v === '' || v === null || v === undefined;
      const sel = (multiple ? (Array.isArray(value) ? value : []) : [value]).filter((v) => !empty(v));
      const rows = [];
      (items || []).forEach((it, i) => {
        if (i % n === 0) rows.push([]);
        rows[rows.length - 1].push({ ...it, _i: i, _on: !empty(it.value) && sel.indexOf(it.value) > -1 });
      });
      const foldable = collapse > 0 && rows.length > collapse;
      // 选中项落在折叠区时展开，避免选中态被藏起来
      const hiddenOn = foldable && rows.slice(collapse).some((row) => row.some((it) => it._on));
      const expanded = this.data.expanded || hiddenOn;
      this.setData({ rows, foldable, expanded, shown: foldable && !expanded ? rows.slice(0, collapse) : rows });
    },
  },
  methods: {
    onFold() {
      const expanded = !this.data.expanded;
      const { rows, collapse } = this.data;
      this.setData({ expanded, shown: expanded ? rows : rows.slice(0, collapse) });
    },
    onTab(e) { this.triggerEvent('tab', { index: e.detail.index }); },
    onItem(e) {
      const item = this.data.items[e.currentTarget.dataset.i];
      if (!item) return;
      if (this.data.multiple) {
        const cur = Array.isArray(this.data.value) ? this.data.value.slice() : [];
        const k = cur.indexOf(item.value);
        if (k > -1) cur.splice(k, 1); else cur.push(item.value);
        this.triggerEvent('change', { value: cur, items: this.data.items.filter((it) => cur.indexOf(it.value) > -1) });
        return;
      }
      const same = item && item.value === this.data.value;
      this.triggerEvent('change', same ? { value: '', item: null } : { value: item.value, item });
    },
  },
});
