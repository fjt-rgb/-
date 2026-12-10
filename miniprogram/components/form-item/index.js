/** 表单行：label + 内容插槽；vertical 上下排列；required 红星；arrow 可点 */
Component({
  options: { multipleSlots: true },
  properties: { label: String, required: Boolean, vertical: Boolean, arrow: Boolean, value: String, placeholder: String, tip: String },
});
