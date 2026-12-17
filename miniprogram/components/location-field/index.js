/**
 * 地址行 + 地图选点 + 经纬度（原 poi-edit / pob-from / shop-edit 的「地理位置 + 地图按钮 + 经度 + 纬度」）
 * value: {address, province, city, area, provinceCode, cityCode, areaCode, longitude, latitude}
 * events: change {value}
 * 选点：wx.chooseLocation → 后端逆地址解析（路径待后端定，未定前按地址串拆省市区）→ 回填
 * 原前端直连 apis.map.qq.com 并持 key：重构后前端不持任何地图 key
 */
const { request } = require('../../utils/request');

// TODO（待后端）：逆地址解析代理路径，入参 lat,lng；返回 {province, city, district, adcode}。为空时跳过
const GEOCODER_PATH = '';

/** 按地址串拆省 / 市 / 区（「北京市朝阳区…」「广东省深圳市南山区…」） */
function splitRegion(addr) {
  const s = addr || '';
  const m = s.match(/^(.+?(?:省|自治区|特别行政区)|北京市|天津市|上海市|重庆市)?(.+?(?:市|自治州|地区|盟))?(.+?(?:区|县|市|旗))?/);
  if (!m) return {};
  let [, province = '', city = '', area = ''] = m;
  if (/^(北京|天津|上海|重庆)市$/.test(province)) {
    // 直辖市：原逻辑市名写「市辖区」
    if (!area && city) { area = city; }
    city = '市辖区';
  }
  return { province, city, area };
}

async function reverse(lat, lng) {
  if (!GEOCODER_PATH) return null;
  const res = await request({ url: GEOCODER_PATH, data: { lat, lng }, silent: true });
  const d = res.data || {};
  return { province: d.province || '', city: d.city || '', area: d.district || d.area || '', areaCode: d.adcode || '' };
}

Component({
  properties: {
    value: { type: Object, value: {} },
    label: { type: String, value: '地理位置' },
    required: Boolean,
    error: String, // 标红的字段：address | longitude | latitude
    placeholder: { type: String, value: '请填写或点右侧地图选择' },
  },
  methods: {
    emit(patch) { this.triggerEvent('change', { value: { ...(this.data.value || {}), ...patch } }); },
    onAddr(e) { this.emit({ address: e.detail.value }); },
    onLng(e) { this.emit({ longitude: e.detail.value }); },
    onLat(e) { this.emit({ latitude: e.detail.value }); },
    async onMap() {
      const v = this.data.value || {};
      const opt = v.latitude && v.longitude ? { latitude: Number(v.latitude), longitude: Number(v.longitude) } : {};
      let loc;
      try {
        loc = await new Promise((resolve, reject) => wx.chooseLocation({ ...opt, success: resolve, fail: reject }));
      } catch (e) {
        const msg = (e && e.errMsg) || '';
        if (/cancel/.test(msg)) return;
        if (/auth|deny|permission/i.test(msg)) {
          const r = await new Promise((resolve) => wx.showModal({ title: '需要位置权限', content: '选点需要使用你的位置信息，可前往设置开启，或直接手动填写地址与经纬度', confirmText: '去设置', cancelText: '手动填写', success: resolve, fail: () => resolve({}) }));
          if (r.confirm) wx.openSetting();
          return;
        }
        wx.showToast({ title: '地图选点不可用，请手动填写', icon: 'none' });
        return;
      }
      const address = `${loc.address || ''}${loc.name && !(loc.address || '').includes(loc.name) ? loc.name : ''}`;
      const base = { address, longitude: String(loc.longitude), latitude: String(loc.latitude) };
      let region = null;
      try { region = await reverse(loc.latitude, loc.longitude); } catch (e) { region = null; }
      if (!region) region = splitRegion(loc.address);
      if (!region.province) wx.showToast({ title: '未能识别省市区，请核对地址', icon: 'none' });
      this.emit({ ...base, provinceCode: '', cityCode: '', areaCode: '', ...region });
    },
  },
});
