export const en = {
  selectPlaceholder: "Select",
  decrease: (label: string) => `Decrease ${label}`,
  increase: (label: string) => `Increase ${label}`,
  colorFormat: "Color format",
  eyedropper: "Pick a color from the screen",
  cmykNote: "Approximate, based on the screen. Print profiles aren't applied.",
  saturationBrightness: "Saturation and brightness",
  saturationBrightnessValue: (s: number, v: number) => `Saturation ${s}%, brightness ${v}%`,
  hue: "Hue",
  pickColor: (label: string) => `Pick ${label} color`,
  colorValue: (label: string) => `${label} value`,
};

export const ko: typeof en = {
  selectPlaceholder: "선택",
  decrease: (label) => `${label} 줄이기`,
  increase: (label) => `${label} 늘리기`,
  colorFormat: "색 값 형식",
  eyedropper: "화면에서 색 찍기",
  cmykNote: "화면 기준 근사값이다. 인쇄 프로파일은 반영하지 않는다.",
  saturationBrightness: "채도와 명도",
  saturationBrightnessValue: (s, v) => `채도 ${s}%, 명도 ${v}%`,
  hue: "색조",
  pickColor: (label) => `${label} 색 선택`,
  colorValue: (label) => `${label} 값`,
};
