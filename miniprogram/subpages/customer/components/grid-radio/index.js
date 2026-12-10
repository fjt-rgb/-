/** 三列宫格单选，再点取消（原 taro-base CustomGridChecked）；事件 change {item|null} */
Component({
  properties: { items: { type: Array, value: [] }, value: { type: String, value: '' } },
  methods: {
    onTap(e) {
      const item = this.data.items[e.currentTarget.dataset.i];
      this.triggerEvent('change', { item: item && String(item.value) === this.data.value ? null : item });
    },
  },
});
