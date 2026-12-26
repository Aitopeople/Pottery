import { defineEffect, layer } from "@/lib/effects";

/**
 * Fluted glass: what is below seen through a pane of parallel half-cylinders. Each flute bends the view toward
 * its own centre line, most at its edges (the slope of a half-cylinder, refracted by a set amount); red and blue
 * bend a little more and less than green (dispersion); each flute catches a soft highlight on one side and a
 * dark seam where it meets the next. A gather: what is below renders to a texture first (two passes).
 * Spec: effect.md.
 */
export const flutedGlass = defineEffect({
  name: "fluted-glass",
  kind: "gather",
  tier: "T2",
  description: { en: "Reeded glass over the layers below: refraction per flute, dispersion, highlights", ko: "아래 레이어 위에 얹는 골 유리. 골마다 굴절, 분산, 하이라이트" },
  mood: ["premium", "architectural", "calm", "glass"],
  props: {
    size: { type: "number", default: 36, range: [6, 400], step: 1, description: { en: "Flute width in CSS px", ko: "골 하나의 너비(CSS px)" } },
    angle: { type: "number", default: 0, range: [-90, 90], step: 1, description: { en: "0: vertical flutes; 90: horizontal", ko: "0이면 세로 골, 90이면 가로 골" } },
    refraction: { type: "number", default: 0.5, range: [0, 2], step: 0.05, bindable: ["scroll", "intro", "pointer"] },
    dispersion: { type: "number", default: 0.12, range: [0, 0.5], step: 0.01 },
    highlight: { type: "number", default: 0.3, range: [0, 1], step: 0.05 },
  },
  uses: [],
  glsl: /* glsl */ `
vec4 effect(Ctx c, sampler2D below) {
  float a = radians(p_angle);
  vec2 across = vec2(cos(a), sin(a));
  // -0.5..0.5 across one flute.
  float x = fract(dot(c.px, across) / p_size) - 0.5;
  // A half-cylinder's slope, x / sqrt(r² - x²), kept finite at the seam.
  float slope = x / sqrt(max(0.3 - x * x, 0.02));
  vec2 shift = across * slope * p_refraction * p_size / c.res;
  vec2 uv = c.uv - shift;
  vec4 g = texture(below, uv);
  float r = texture(below, uv - shift * p_dispersion).r;
  float b = texture(below, uv + shift * p_dispersion).b;
  vec4 col = vec4(r, g.g, b, g.a);
  // A highlight on each flute's lit side and a dark seam where flutes meet.
  float q = (x + 0.2) / 0.09;
  float spec = exp(-q * q) * p_highlight;
  float seam = smoothstep(0.4, 0.5, abs(x)) * 0.3 * p_highlight;
  col.rgb *= 1.0 - seam;
  col.rgb += vec3(spec) * max(col.a, 0.2);
  col.a = max(col.a, spec * 0.2);
  return col;
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<FlutedGlass size={36} />` above the layers it covers; put `mask` on it to glaze only a shape. */
export const FlutedGlass = layer(flutedGlass);
