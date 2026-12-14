/** Geometry limits used by both dashboard editors and the save route. */
const ranges: Record<string, [number, number]> = {
  "component.checkbox.size": [16, 32],
  "component.switch.thumb-size": [16, 28],
  "component.slider.thumb-size": [16, 28],
  "component.slider.track-height": [2, 12],
  "component.tabs-list.indicator": [1, 6],
  "component.number-field.input-width": [48, 240],
};

export function dimensionLimits(path: string): [number, number?] {
  if (Object.hasOwn(ranges, path)) return ranges[path];
  if (path === "spacing.touch" || path.startsWith("spacing.control-") || controlReference(path)) return [24];
  return [/^(text|breakpoint|container)\./.test(path) ? 1 : 0];
}

export function controlReference(path: string) {
  return ["component.table-head.height", "component.calendar.cell-size", "component.number-field.button-width"].includes(path);
}
