import { defineEffect, layer } from "@/lib/effects";

/**
 * Light rays: shafts of light fanning out from a source, made of simplex noise read around the source's angle
 * (on the direction vector, so there is no seam) and multiplied by pulses that flow outward along the radius,
 * with a glow at the source. Bloom slides the result between alpha-over and additive light. In a light theme
 * the shafts are drawn as ink: deeper tints whose coverage is their alpha. Spec: effect.md.
 *
 * Structure after Paper Shaders' god-rays (Apache-2.0, paper.design): angular noise times light pulsing along
 * the radius, a glow at the source, and bloom mixing alpha-over with additive light. The code is written for
 * Pottery.
 */
export const lightRays = defineEffect({
  name: "light-rays",
  kind: "generator",
  tier: "T1",
  description: { en: "Shafts of light fanning out from a source", ko: "광원에서 부채꼴로 퍼지는 빛줄기" },
  mood: ["dramatic", "cinematic", "hopeful", "atmospheric"],
  props: {
    colors: { type: "colors", default: ["--color-graphic-2", "--color-graphic-1"], min: 1, max: 4 },
    origin: { type: "vec2", default: [0.5, 1.1], range: [-0.5, 1.5], bindable: ["pointer", "scroll", "intro"] },
    spread: { type: "number", default: 0.45, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
    intensity: { type: "number", default: 1, range: [0, 2], step: 0.01, bindable: ["scroll", "intro", "pointer"] },
    bloom: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    density: { type: "number", default: 0.5, range: [0, 1], step: 0.01 },
    follow: { type: "number", default: 0.3, range: [0, 1], step: 0.01 },
    speed: { type: "number", default: 0.5, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "noise.simplex2", "color.oklab", "finish.tonemap", "finish.applyReveal"],
  glsl: /* glsl */ `
vec3 rampAt(float u) {
  int n = max(p_colors_count, 1);
  float x = clamp(u, 0.0, 1.0) * float(n - 1);
  int i = int(floor(x));
  int j = min(i + 1, n - 1);
  return mix(p_colors[i].xyz, p_colors[j].xyz, x - float(i));
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed + c.seed * 11.0;
  vec2 p = coord_aspect(c.uv, c.aspect);
  vec2 o = coord_aspect(p_origin, c.aspect);
  // The shafts aim at the middle of the canvas; a fine pointer pulls the source sideways toward it.
  vec2 axis = length(o) > 1e-3 ? -normalize(o) : vec2(0.0, -1.0);
  if (c.pointer.x >= 0.0) o.x = mix(o.x, coord_aspect(c.pointer, c.aspect).x, p_follow);

  vec2 d = p - o;
  float r = length(d);
  vec2 dir = d / max(r, 1e-4);

  // The fan: full strength along the axis, fading out at the spread's half angle.
  float half_ = mix(0.12, 3.1416, p_spread);
  float ca = dot(dir, axis);
  float fan = smoothstep(cos(half_), mix(cos(half_), 1.0, 0.45), ca);

  // Shafts: noise around the source (on the direction, so no seam), sharpened, times pulses flowing outward.
  float k = mix(3.0, 11.0, p_density);
  float a1 = noise_simplex2(dir * k + vec2(t * 0.11, -t * 0.07));
  float a2 = noise_simplex2(dir * k * 2.7 + vec2(-t * 0.16, t * 0.09) + 17.0);
  float shafts = smoothstep(-0.15, 0.9, a1) * (0.55 + 0.45 * smoothstep(-0.6, 0.8, a2));
  // Pulses streaming outward, broken up by the angular noise so they do not form rings.
  float flow = 0.6 + 0.4 * sin(r * 9.0 - t * 2.4 + a1 * 3.0 + a2 * 2.0);
  float reach = 1.0 / (1.0 + r * r * 2.2);
  float glow = exp(-r * r * 22.0) * 1.4 + exp(-r * 3.5) * 0.3;
  float light = p_intensity * (shafts * flow * reach * fan + glow);

  // Color across the fan; the core goes toward white as light piles up.
  float u = 0.5 + 0.5 * dot(dir, vec2(-axis.y, axis.x));
  vec3 lab = rampAt(u);
  lab = mix(lab, vec3(1.0, 0.0, 0.0), clamp(glow * 0.7, 0.0, 0.75));

  vec4 col;
  if (c.dark > 0.5) {
    // Light: tonemapped, and bloom moves it from alpha-over toward additive (alpha shrinks, color stays).
    vec3 rgb = finish_tanh(color_oklabToLinear(lab) * light * 3.0);
    float cover = max(rgb.r, max(rgb.g, rgb.b));
    col = vec4(rgb, cover * mix(1.0, 0.2, p_bloom));
  } else {
    // Ink: a deeper tint of the same colors, its coverage the alpha; bloom softens how much it covers.
    float ia = clamp(light * mix(0.55, 0.38, p_bloom), 0.0, 0.75);
    col = vec4(color_oklabToLinear(vec3(lab.x * 0.78, lab.yz * 1.2)) * ia, ia);
  }
  return finish_applyReveal(col, c.reveal, FINISH_REVEAL_ALPHA, c.uv, c.aspect);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 3000,
  reveal: "alpha",
  themes: { light: "ink" },
});

/** `<LightRays origin={[0.5, 1.1]} />` inside `<EffectCanvas>`; `blend="screen"` over another generator. */
export const LightRays = layer(lightRays);
