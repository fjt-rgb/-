/** 图标选择浮层（原「素材图标 / 内容库图标」AtFloatLayout + QwSvgLogo） */
const { ICONS } = require('../../utils/const');

Component({
  properties: { show: Boolean, title: { type: String, value: '选择图标' }, value: String },
  data: { icons: ICONS },
  methods: {
    onPick(e) { this.triggerEvent('select', { value: e.currentTarget.dataset.v }); },
    onClose() { this.triggerEvent('close'); },
  },
});
