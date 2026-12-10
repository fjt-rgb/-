/** 空 / 错误状态：type=empty|error，error 时显示重试 */
Component({
  properties: { text: { type: String, value: '暂无数据' }, type: { type: String, value: 'empty' }, action: String },
  methods: { onAction() { this.triggerEvent('action'); } },
});
