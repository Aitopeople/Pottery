import { defineEffect, layer } from "@/lib/effects";

/**
 * Halftone: a rotated screen of cells, each with a round dot whose area matches the tone below. `ink` prints
 * dots of the ink color on the paper color, scaled between the two tokens' lightness so the image reads the
 * same in light and dark themes; `color` keeps the color below inside the dots and leaves the page showing
 * between them; `cmyk` separates the color into cyan, magenta, yellow and black screens at the classic angles
 * (15°, 75°, 0°, 45°, turned by `angle`) and prints them on white. Spec: effect.md.
 */
export const halftone = defineEffect({
  name: "halftone",
  kind: "pointwise",
  tier: "T1",
  edges: true,
  description: { en: "A printed dot screen over the layers below: ink on paper, the colors below, or CMYK", ko: "아래 레이어 위에 인쇄 망점을 얹는다. 종이 위 잉크, 아래 색 그대로, 또는 CMYK" },
  mood: ["print", "retro", "editorial", "graphic", "comic"],
  props: {
    mode: { type: "enum", options: ["ink", "color", "cmyk"], default: "ink", compileTime: true },
    size: { type: "number", default: 8, range: [4, 40], step: 0.5, bindable: ["scroll", "intro"] },
    angle: { type: "number", default: 45, range: [0, 90], step: 1 },
    ink: { type: "color", default: "--color-fg" },
    paper: { type: "color", default: "--color-surface" },
  },
  uses: ["color.oklab", "finish.halftoneCell"],
  glsl: /* glsl */ `
const int INK = 0;
const int COLOR = 1;

// The ink coverage of one screen at this pixel: a dot centered in its cell whose area is the coverage.
float screen(Ctx c, float coverage, float degrees) {
  vec4 cell = finish_halftoneCell(c.px, p_size, radians(degrees));
  return finish_halftoneDot(cell.xy, clamp(coverage, 0.0, 1.0));
}

vec4 effect(Ctx c, vec4 below) {
  if (below.a <= 0.0) return vec4(0.0);
  vec3 straight = max(below.rgb / below.a, 0.0);
  if (p_mode == INK) {
    // Coverage runs from the paper's lightness (no ink) to the ink's (full ink), so the image keeps its
    // light and dark parts whichever token is the darker one.
    float l = color_linearToOklab(straight).x;
    float lp = p_paper.x;
    float li = p_ink.x;
    float coverage = (l - lp) / (abs(li - lp) > 1e-3 ? li - lp : 1e-3);
    float cover = screen(c, coverage, p_angle);
    vec3 rgb = mix(color_oklabToLinear(p_paper.xyz), color_oklabToLinear(p_ink.xyz), cover);
    return vec4(rgb * below.a, below.a);
  }
  if (p_mode == COLOR) {
    // Dots of the color below; their area follows its lightness, so light areas get large dots.
    float l = color_linearToOklab(straight).x;
    float cover = screen(c, l, p_angle);
    return below * cover;
  }
  // CMYK on white: separate in display (sRGB) terms, as print does, then multiply the inks.
  vec3 s = clamp(color_linearToSrgb(straight), 0.0, 1.0);
  float k = 1.0 - max(max(s.r, s.g), s.b);
  vec3 cmy = k < 1.0 ? (1.0 - s - k) / (1.0 - k) : vec3(0.0);
  float dc = screen(c, cmy.x, p_angle - 30.0);
  float dm = screen(c, cmy.y, p_angle + 30.0);
  float dy = screen(c, cmy.z, p_angle - 45.0);
  float dk = screen(c, k, p_angle);
  vec3 printed = vec3(1.0 - dc, 1.0 - dm, 1.0 - dy) * (1.0 - dk);
  return vec4(color_srgbToLinear(printed) * below.a, below.a);
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Halftone size={8} angle={45} />` inside `<EffectCanvas>`, above the layers it screens. */
export const Halftone = layer(halftone);
