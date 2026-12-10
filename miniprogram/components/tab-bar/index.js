/** 自定义底栏（原 page-tabBar .tabBar）：list 为过滤后的 Tab，current 为当前 key；切换触发 change */
Component({
  properties: { list: { type: Array, value: [] }, current: String },
  methods: {
    onTap(e) {
      const { key } = e.currentTarget.dataset;
      if (key !== this.data.current) this.triggerEvent('change', { key });
    },
  },
});
