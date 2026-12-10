/** 列表项（替代 taro-ui AtListItem）：title / note / extra / arrow / icon；点击用宿主 bind:tap（原生冒泡，只触发一次） */
Component({
  options: { multipleSlots: true },
  properties: { title: String, note: String, extra: String, arrow: Boolean, icon: String, required: Boolean, border: { type: Boolean, value: true } },
});
