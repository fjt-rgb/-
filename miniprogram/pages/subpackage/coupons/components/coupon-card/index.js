/**
 * 券卡（替代原生 component/coupon）：左面额（现金 ￥X / 折扣 X折 + 门槛），右类型、券名、有效期、场景、门店、剩余/总量
 * properties: item（services/coupon.decorate 结果）· selectable · checked · brief（选择模式不显示场景与门店）
 * events: open{id} · check{id}（selectable 时）
 */
Component({
  properties: { item: Object, selectable: Boolean, checked: Boolean, brief: Boolean },
  methods: {
    onTap() {
      const { id } = this.data.item;
      if (this.data.selectable) this.triggerEvent('check', { id });
      else this.triggerEvent('open', { id });
    },
  },
});
