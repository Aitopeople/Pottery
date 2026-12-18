import { defineEffect, layer } from "@/lib/effects";

/**
 * Flow field: fbm pushed around by more fbm (domain warping), one or two levels deep, colored from the token
 * colors by the warped value and by the warp vectors themselves, so the folds read as ink moving through
 * water. Domain warping costs 30–47× the baseline, so this is a T2 field: it renders at half resolution and
 * is upscaled. With one level the field and its composite measure about 11× together, inside T1's 16×, so that
 * configuration counts as T1 in the page budget (`budgetWhen`); it is still drawn as a field. Spec: effect.md.
 */
export const flowField = defineEffect({
  name: "flow-field",
  kind: "generator",
  tier: "T2",
  description: { en: "Ink-like folds of color that flow and curl", ko: "잉크처럼 흐르고 말려 드는 색의 주름" },
  mood: ["fluid", "organic", "dramatic", "premium"],
  timeInputs: ["speed"],
  props: {
    colors: { type: "colors", default: ["--color-decor-1-soft", "--color-decor-2", "--color-decor-2-soft", "--color-decor-1"], min: 2, max: 8 },
    scale: { type: "number", default: 1.6, range: [0.5, 4], step: 0.01 },
    warp: { type: "number", default: 1.4, range: [0, 3], step: 0.01, bindable: ["scroll", "intro", "pointer"] },
    levels: { type: "int", default: 2, range: [1, 2], compileTime: true },
    speed: { type: "number", default: 0.4, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "noise.warp1", "noise.warp2", "color.oklab"],
  glsl: /* glsl */ `
vec3 colorAt(int i) {
  return p_colors[min(i, max(p_colors_count, 1) - 1)].xyz;
}

// The ramp through the colors in OKLab: u = 0 is the first color, 1 the last.
vec3 rampAt(float u) {
  int n = max(p_colors_count, 1);
  float x = clamp(u, 0.0, 1.0) * float(n - 1);
  int i = int(floor(x));
  return mix(colorAt(i), colorAt(i + 1), x - float(i));
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed;
  vec2 p = coord_aspect(c.uv, c.aspect) * p_scale + vec2(t * 0.06, c.seed * 3.7 - t * 0.025);
  vec2 q;
  vec2 r;
  float n;
  if (p_levels == 2) {
    n = noise_warp2(p, p_warp, 4, q, r);
  } else {
    n = noise_warp1(p, p_warp, 4, q);
    r = q.yx;
  }

  // The value runs the ramp; the warp vectors pull toward the last color where the fold is strongest and
  // toward the second where it turns, the way ink thins and gathers.
  vec3 lab = rampAt(smoothstep(0.18, 0.82, n));
  lab = mix(lab, colorAt(p_colors_count - 1), clamp(dot(q, q) * 0.9 - 0.25, 0.0, 0.45));
  lab = mix(lab, colorAt(1), clamp(abs(r.x) * 0.6, 0.0, 0.45));
  // A soft sheen along the folds.
  lab.x += 0.05 * (smoothstep(0.45, 0.9, n) - 0.5);

  return vec4(color_oklabToLinear(lab), 1.0);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 6000,
  reveal: "alpha",
  budgetWhen: [{ props: { levels: 1 }, as: "T1" }],
});

/** `<FlowField levels={2} colors={[…]} />` inside `<EffectCanvas>`: the one T2 layer of its viewport (`levels={1}` counts as T1). */
export const FlowField = layer(flowField);
