/**
 * 详情位置卡（替代原详情只列经纬度数字）：原生 map 只做展示，单个 marker；「导航」调 wx.openLocation
 * value: {address, province, city, area, longitude, latitude}；name 用作导航标题
 */
function coordinate(value, limit) {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) && Math.abs(number) <= limit ? number : null;
}

Component({
  properties: { value: { type: Object, value: {} }, name: String },
  data: { lat: 0, lng: 0, ok: false, markers: [] },
  observers: {
    value(v) {
      const lat = coordinate(v && v.latitude, 90);
      const lng = coordinate(v && v.longitude, 180);
      const ok = lat !== null && lng !== null;
      this.setData({ ok, lat: lat || 0, lng: lng || 0, markers: ok ? [{ id: 1, latitude: lat, longitude: lng, width: 28, height: 36 }] : [] });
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
