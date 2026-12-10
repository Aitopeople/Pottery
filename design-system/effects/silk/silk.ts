import { defineEffect, layer } from "@/lib/effects";

/**
 * Silk: a sheet of satin folding slowly under a studio light. A repeated trigonometric warp makes the folds;
 * its Jacobian is carried through the loop, so the surface normal is exact (no finite differences); the normal
 * lights the cloth with a wrapped diffuse term, a soft-box reflection, a top-to-bottom studio ramp and a
 * Schlick Fresnel rim. The colors are the dye; the light sets the lightness, deep in a dark theme and pale in a
 * light one. Tier T1: one pass at full resolution, so the thin highlights along the folds stay sharp. Spec: effect.md.
 *
 * Techniques, all public: a repeated sine warp (the "iterated trigonometric warp" of domain-warping write-ups,
 * after I. Quilez, "Domain warping", iquilezles.org/articles/warp), its Jacobian by the chain rule, a Schlick
 * (1994) Fresnel term and a one-dimensional Kajiya-Kay (1989) anisotropic highlight. The look (satin under a
 * studio light) was named from the silk backgrounds in the research notes (webgl_effect_techniques.md §5); none
 * of their code was read into this file, and the approach differs (analytic normal, no bloom field).
 */
export const silk = defineEffect({
  name: "silk",
  kind: "generator",
  tier: "T1",
  description: { en: "A sheet of satin folding slowly under a studio light", ko: "스튜디오 조명 아래 천천히 접히는 새틴 한 장" },
  mood: ["luxurious", "calm", "premium", "fluid"],
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-info"], min: 1, max: 8 },
    detail: { type: "int", default: 5, range: [1, 8] },
    scale: { type: "number", default: 1, range: [0.5, 2.5], step: 0.05 },
    sheen: { type: "number", default: 0.6, range: [0, 1], step: 0.01, bindable: ["pointer", "scroll", "intro"] },
    light: { type: "number", default: -0.5, range: [-1, 1], step: 0.01, bindable: ["pointer", "scroll"] },
    speed: { type: "number", default: 0.3, range: [0, 1.5], step: 0.01 },
  },
  uses: ["coord.aspect", "coord.rotate2", "color.oklab", "finish.applyReveal"],
  glsl: /* glsl */ `
// The warped point q(p) and the gradients of its two components, carried through every step (chain rule).
vec2 fold(vec2 p, float t, out vec2 gx, out vec2 gy) {
  gx = vec2(1.0, 0.0);
  gy = vec2(0.0, 1.0);
  float f = 1.0;
  for (int i = 0; i < 8; i++) {
    if (i >= p_detail) break;
    float k = float(i);
    float a = 0.62 / f;
    float sx = f * p.y + t + k * 1.7;
    p.x += a * sin(sx);
    gx += a * f * cos(sx) * gy;
    float sy = f * p.x - 0.7 * t + k * 2.3;
    p.y += a * cos(sy);
    gy -= a * f * sin(sy) * gx;
    f *= 1.55;
  }
  return p;
}

vec3 dye(float t) {
  float n = float(max(p_colors_count, 1));
  float x = clamp(t, 0.0, 1.0) * (n - 1.0);
  int i = int(floor(x));
  int j = min(i + 1, p_colors_count - 1);
  return mix(p_colors[i].xyz, p_colors[j].xyz, smoothstep(0.0, 1.0, fract(x)));
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed + c.seed * 3.1;
  // Long folds running on a diagonal: rotate, then stretch across the folds.
  vec2 s = coord_aspect(c.uv, c.aspect);
  vec2 r = coord_rotate2(s, 0.55);
  vec2 stretch = vec2(1.9, 4.6) * p_scale;
  vec2 gx, gy;
  vec2 q = fold(r * stretch, t, gx, gy);

  // Height: broad swells plus a crease at a little over twice their frequency, and its exact gradient, taken
  // back from the stretched space to the screen.
  float ph = q.y + 0.35 * q.x;
  vec2 gph = gy + 0.35 * gx;
  float pc = 2.3 * ph + 0.8 * q.x;
  float h = sin(ph) + 0.3 * sin(pc);
  vec2 gh = cos(ph) * gph + 0.3 * cos(pc) * (2.3 * gph + 0.8 * gx);
  vec2 gs = coord_rotate2(gh * stretch, -0.55);
  vec3 n = normalize(vec3(-0.1 * gs, 1.0));

  // Studio light: a soft box above, moved sideways by p_light.
  vec3 L = normalize(vec3(p_light * 0.9, 0.75, 0.9));
  float diffuse = clamp((dot(n, L) + 0.35) / 1.35, 0.0, 1.0);
  diffuse *= diffuse;
  // Satin reflects anisotropically: the sheen reads only the slope across the folds, so a highlight is a streak
  // along a fold where that slope faces the light (Kajiya-Kay style, in one dimension).
  vec2 across = coord_rotate2(vec2(0.0, 1.0), -0.55);
  float slope = dot(n.xy, across) / n.z;
  float facing = 0.35 * dot(L.xy, across) + 0.08;
  // Two Gaussians of the same distance, one three times as narrow: the narrow one is the broad one to the
  // ninth power, so one exp serves both (exp and pow are the costly calls here).
  float off = (slope - facing) / 0.3;
  float broad = exp(-off * off);
  float broad2 = broad * broad;
  float broad4 = broad2 * broad2;
  float box = broad4 * broad4 * broad;
  // The view ray (0, 0, -1) reflected about n, written out, for the studio ramp.
  vec3 R = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
  float ramp = smoothstep(-0.7, 0.9, R.y);
  float grazing = 1.0 - clamp(n.z, 0.0, 1.0);
  float grazing2 = grazing * grazing;
  float fresnel = 0.04 + 0.96 * grazing2 * grazing2 * grazing;
  // Valleys between the swells get less light: a cheap occlusion from the height itself.
  float occlusion = mix(0.45, 1.0, smoothstep(-1.3, 1.1, h));

  // The dye drifts along the folds, not across them.
  vec3 lab = dye(0.5 + 0.5 * sin(0.45 * q.x - 0.3 * q.y + 0.6));
  float chroma = length(lab.yz);
  vec2 hue = chroma > 1e-4 ? lab.yz / chroma : vec2(0.0);

  float light = (0.66 * diffuse + 0.22 * ramp + 0.12 * broad) * occlusion;
  vec3 rgb;
  if (c.dark > 0.5) {
    // Deep satin: shadows nearly black, the dye showing in the lit folds, a cool white sheen on top.
    float Lk = mix(0.05, 0.6, light);
    vec3 base = color_oklabToLinear(vec3(Lk, hue * min(chroma, 0.18) * smoothstep(0.04, 0.4, Lk)));
    vec3 tint = color_oklabToLinear(vec3(0.94, hue * 0.025));
    rgb = base + tint * p_sheen * occlusion * (0.75 * box + 0.15 * broad + 0.45 * fresnel * ramp);
  } else {
    // Pale satin: the dye as a tint, shadows mid-light, highlights to white.
    float Lk = mix(0.64, 0.99, light);
    vec3 base = color_oklabToLinear(vec3(Lk, hue * min(chroma, 0.14) * 0.75));
    rgb = base + vec3(1.0) * p_sheen * occlusion * (0.45 * box + 0.12 * fresnel * ramp);
  }
  return finish_applyReveal(vec4(min(rgb, vec3(1.0)), 1.0), c.reveal, FINISH_REVEAL_ALPHA, c.uv, c.aspect);
}
`,
  still: { frame: 0 },
  firstFrameOffset: 6000,
  reveal: "alpha",
});

/** `<Silk colors={["--color-primary", "--color-info"]} sheen={0.6} />` inside `<EffectCanvas>`, as the bottom layer. */
export const Silk = layer(silk);
