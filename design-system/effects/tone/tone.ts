import { defineEffect, layer } from "@/lib/effects";

/**
 * Tone: exposure in linear light (stops), an optional tone map that brings light above 1 back into range, then
 * contrast on OKLab lightness around a mid grey and saturation as OKLab chroma. Working in OKLab keeps hues
 * where they are while contrast and saturation change. Static (T0). Spec: effect.md.
 */
export const tone = defineEffect({
  name: "tone",
  kind: "pointwise",
  tier: "T0",
  description: { en: "Exposure, contrast and saturation of the layers below, with an optional tone map", ko: "아래 레이어의 노출, 대비, 채도를 고치고 필요하면 톤맵을 건다" },
  mood: ["cinematic", "muted", "vivid", "finish"],
  props: {
    exposure: { type: "number", default: 0, range: [-3, 3], step: 0.05 },
    contrast: { type: "number", default: 1, range: [0, 2], step: 0.01 },
    saturation: { type: "number", default: 1, range: [0, 2], step: 0.01 },
    tonemap: { type: "enum", options: ["none", "reinhard", "tanh", "aces"], default: "none", compileTime: true },
  },
  uses: ["color.oklab", "finish.tonemap"],
  glsl: /* glsl */ `
const int REINHARD = 1;
const int TANH = 2;
const int ACES = 3;
// OKLab lightness of a mid grey (sRGB 0.5): contrast pivots here, so mid tones keep their place.
const float PIVOT = 0.6;

vec4 effect(Ctx c, vec4 below) {
  if (below.a <= 0.0) return vec4(0.0);
  vec3 rgb = max(below.rgb / below.a, 0.0) * exp2(p_exposure);
  if (p_tonemap == REINHARD) rgb = finish_reinhard(rgb);
  else if (p_tonemap == TANH) rgb = finish_tanh(rgb);
  else if (p_tonemap == ACES) rgb = finish_aces(rgb);
  vec3 lab = color_linearToOklab(rgb);
  lab.x = max((lab.x - PIVOT) * p_contrast + PIVOT, 0.0);
  lab.yz *= p_saturation;
  return vec4(max(color_oklabToLinear(lab), 0.0) * below.a, below.a);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Tone exposure={0.3} contrast={1.1} />` inside `<EffectCanvas>`, above the layers it corrects. */
export const Tone = layer(tone);
