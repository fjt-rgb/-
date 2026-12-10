/** 分组宫格筛选（原「筛选类型 · 分组」+ CustomGridChecked）：3 列单选，再点取消；loading 显示骨架 */
Component({
  properties: {
    items: { type: Array, value: [] },
    value: { type: String, value: '' },
    loading: Boolean,
  },
  data: { skeleton: [1, 2, 3, 4, 5, 6] },
  methods: {
    onTap(e) {
      const { id } = e.currentTarget.dataset;
      this.triggerEvent('change', { value: id === this.data.value ? '' : id });
    },
  },
});
