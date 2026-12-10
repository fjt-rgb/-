/** 门户底部页签（原 InfoPage 的 AtTabBar）：items [{title, image, selectedImage}] */
Component({
  properties: { items: { type: Array, value: [] }, current: { type: Number, value: 0 } },
  methods: {
    onTap(e) {
      const i = Number(e.currentTarget.dataset.i);
      if (i !== this.data.current) this.triggerEvent('change', { index: i });
    },
  },
});
