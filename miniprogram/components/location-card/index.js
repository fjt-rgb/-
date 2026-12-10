/**
 * 详情位置卡（替代原详情只列经纬度数字）：原生 map 只做展示，单个 marker；「导航」调 wx.openLocation
 * value: {address, province, city, area, longitude, latitude}；name 用作导航标题
 */
Component({
  properties: { value: { type: Object, value: {} }, name: String },
  data: { lat: 0, lng: 0, ok: false, markers: [] },
  observers: {
    value(v) {
      const lat = Number(v && v.latitude); const lng = Number(v && v.longitude);
      const ok = !!(lat && lng && Math.abs(lat) <= 90 && Math.abs(lng) <= 180);
      this.setData({ ok, lat, lng, markers: ok ? [{ id: 1, latitude: lat, longitude: lng, width: 28, height: 36 }] : [] });
    },
  },
  methods: {
    onNav() {
      if (!this.data.ok) return;
      const v = this.data.value || {};
      wx.openLocation({ latitude: this.data.lat, longitude: this.data.lng, name: this.data.name || '', address: v.address || '' });
    },
  },
});
