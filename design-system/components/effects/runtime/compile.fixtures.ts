/**
 * Test fixtures for the compiler: a small standard-chunk registry and one effect of every kind. Not part of the
 * installed runtime. The GLSL is valid, so the slow test compiles it in a browser.
 */

import { defineEffect } from "../define";
import type { EffectDefinition, LayerCommon, LayerNode } from "../types";
import type { StdRegistry } from "./compile-glsl";

export const fakeStd: StdRegistry = {
  "noise.hash": {
    deps: [],
    glsl: `uint pcgHash(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float hash11(float p) { return float(pcgHash(floatBitsToUint(p))) / 4294967295.0; }
float hash21(vec2 p) { return float(pcgHash(floatBitsToUint(p.x) ^ pcgHash(floatBitsToUint(p.y)))) / 4294967295.0; }`,
  },
  "noise.value2": {
    deps: ["noise.hash"],
    glsl: `float value2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0)), u.x), u.y);
}`,
  },
  "noise.fbm": {
    deps: ["noise.value2"],
    glsl: `const int FBM_OCTAVES = POTTERY_COARSE == 1 ? 3 : 5;
float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < FBM_OCTAVES; i++) {
    s += a * value2(p);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.0;
    a *= 0.5;
  }
  return s;
}`,
  },
  "color.oklab": {
    deps: [],
    glsl: `vec3 oklabToLinear(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
}`,
  },
  "color.ramp": {
    deps: ["color.oklab"],
    glsl: `vec3 rampColor(vec4 stops[8], int count, float t) {
  vec3 c = stops[0].xyz;
  for (int i = 1; i < 8; i++) {
    if (i >= count) break;
    c = mix(c, stops[i].xyz, clamp((t - stops[i - 1].w) / max(stops[i].w - stops[i - 1].w, 1e-5), 0.0, 1.0));
  }
  return oklabToLinear(c);
}`,
  },
};

const text = (en: string) => ({ en, ko: en });

export const mesh = defineEffect({
  name: "mesh",
  kind: "generator",
  tier: "T1",
  description: text("Soft color fields"),
  props: {
    colors: { type: "colors", default: ["--color-brand-500", "--color-info-500", "--color-neutral-900"], min: 2, max: 8 },
    speed: { type: "number", default: 0.4, range: [0, 2] },
    swirl: { type: "number", default: 0.3, range: [-1, 1], step: 0.01, bindable: ["pointer", "scroll"] },
  },
  uses: ["noise.fbm", "color.oklab"],
  glsl: /* glsl */ `
float wave(vec2 p) {
  return 0.5 + 0.5 * sin(p.x * 3.0 + p.y * 2.0);
}
vec4 effect(Ctx c) {
  vec2 p = c.uv * vec2(c.aspect, 1.0) + c.time * p_speed;
  float t = fbm(p * 2.0 + p_swirl);
  vec3 col = oklabToLinear(p_colors[0].xyz);
  for (int i = 1; i < 8; i++) {
    if (i >= p_colors_count) break;
    col = mix(col, oklabToLinear(p_colors[i].xyz), wave(p + float(i)) * t);
  }
  return vec4(col, 1.0);
}
`,
});

export const gradient = defineEffect({
  name: "gradient",
  kind: "generator",
  tier: "T0",
  description: text("A still two-color gradient"),
  props: {
    from: { type: "color", default: "--color-brand-500" },
    to: { type: "color", default: "--color-neutral-900" },
  },
  uses: ["color.oklab"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  return vec4(mix(oklabToLinear(p_from.xyz), oklabToLinear(p_to.xyz), c.uv.y), 1.0);
}
`,
});

export const rays = defineEffect({
  name: "rays",
  kind: "generator",
  tier: "T1",
  description: text("Light rays from the top"),
  props: { intensity: { type: "number", default: 0.5, range: [0, 1] } },
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 d = c.uv - vec2(0.5, 1.0);
  float r = (0.5 + 0.5 * sin(atan(d.x, d.y) * 12.0 + c.time)) * p_intensity;
  return vec4(r);
}
`,
});

export const grain = defineEffect({
  name: "grain",
  kind: "pointwise",
  tier: "T1",
  description: text("Film grain"),
  props: { amount: { type: "number", default: 0.08, range: [0, 0.5] } },
  uses: ["noise.hash"],
  glsl: /* glsl */ `
vec4 effect(Ctx c, vec4 below) {
  float n = hash21(c.px + fract(c.time) * 100.0) - 0.5;
  return below + vec4(vec3(n * p_amount), 0.0) * below.a;
}
`,
});

export const vignette = defineEffect({
  name: "vignette",
  kind: "pointwise",
  tier: "T0",
  description: text("Darker edges"),
  props: { amount: { type: "number", default: 0.5, range: [0, 1] } },
  glsl: /* glsl */ `
vec4 effect(Ctx c, vec4 below) {
  float d = distance(c.uv, vec2(0.5));
  return below * (1.0 - smoothstep(0.3, 0.8, d) * p_amount);
}
`,
});

export const swirl = defineEffect({
  name: "swirl",
  kind: "warp",
  tier: "T1",
  description: text("Twists the layers below"),
  props: { amount: { type: "number", default: 1, range: [-6, 6], bindable: ["pointer"] } },
  glsl: /* glsl */ `
vec2 effect(Ctx c, vec2 uv) {
  vec2 d = uv - 0.5;
  float a = p_amount * max(0.0, 1.0 - length(d) * 2.0);
  return 0.5 + mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
}
`,
});

export const ripple = defineEffect({
  name: "ripple",
  kind: "warp",
  tier: "T1",
  description: text("Ripples the layers below"),
  glsl: /* glsl */ `
vec2 effect(Ctx c, vec2 uv) {
  return uv + 0.01 * vec2(sin(uv.y * 40.0 + c.time), 0.0);
}
`,
});

export const blur = defineEffect({
  name: "blur",
  kind: "gather",
  tier: "T1",
  description: text("A small box blur"),
  props: { radius: { type: "number", default: 2, range: [0, 8] } },
  glsl: /* glsl */ `
vec4 tap(sampler2D s, vec2 uv) {
  return texture(s, uv);
}
vec4 effect(Ctx c, sampler2D below) {
  vec4 sum = vec4(0.0);
  vec2 texel = p_radius / c.res;
  for (int i = -1; i <= 1; i++) {
    for (int j = -1; j <= 1; j++) {
      sum += tap(below, c.uv + vec2(float(i), float(j)) * texel);
    }
  }
  return sum / 9.0;
}
`,
});

export const bloom = defineEffect({
  name: "bloom",
  kind: "gather",
  tier: "T2",
  description: text("Glow from the mip levels below"),
  props: { strength: { type: "number", default: 0.6, range: [0, 2] } },
  glsl: /* glsl */ `
vec4 effect(Ctx c, sampler2D below) {
  vec4 base = texture(below, c.uv);
  vec4 glow = textureLod(below, c.uv, 3.0) + textureLod(below, c.uv, 5.0);
  return base + glow * p_strength;
}
`,
});

export const trail = defineEffect({
  name: "trail",
  kind: "history",
  tier: "T3",
  description: text("What was drawn fades out slowly"),
  props: { decay: { type: "number", default: 0.92, range: [0, 0.99] } },
  glsl: /* glsl */ `
vec4 effect(Ctx c, sampler2D below, sampler2D prev) {
  return max(texture(below, c.uv), texture(prev, c.uv) * p_decay);
}
`,
});

export const circle = defineEffect({
  name: "circle",
  kind: "shape",
  tier: "T1",
  description: text("A circle in the middle"),
  props: { radius: { type: "number", default: 120, range: [0, 2000] } },
  glsl: /* glsl */ `
float effect(Ctx c) {
  return length(c.px - c.res * 0.5) - p_radius;
}
`,
});

export const domainWarp = defineEffect({
  name: "domain-warp",
  kind: "generator",
  tier: "T2",
  description: text("fbm warped by fbm"),
  uses: ["noise.fbm"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  vec2 p = c.uv * 3.0;
  vec2 q = vec2(fbm(p), fbm(p + 5.2));
  float f = fbm(p + 4.0 * q + c.time * 0.1);
  return vec4(vec3(f), 1.0);
}
`,
});

export const anchors = defineEffect({
  name: "anchors",
  kind: "generator",
  tier: "T1",
  description: text("Color points the CPU moves"),
  props: { count: { type: "int", default: 5, range: [2, 8] } },
  extra: { points: { type: "vec2[]", size: 8 } },
  cpu: (props) => ({ points: Array.from({ length: props.count * 2 }, (_, i) => i / 10) }),
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  float d = 1.0;
  for (int i = 0; i < 8; i++) {
    if (i >= p_count) break;
    d = min(d, distance(c.uv, x_points[i]));
  }
  return vec4(vec3(1.0 - d), 1.0);
}
`,
});

export const stepped = defineEffect({
  name: "stepped",
  kind: "generator",
  tier: "T1",
  description: text("Bands whose count is part of the shader"),
  props: {
    bands: { type: "int", default: 4, range: [1, 8], compileTime: true },
    distortion: { type: "number", default: 0, range: [0, 1], recompile: { crosses: 0 } },
    style: { type: "enum", options: ["soft", "hard"], default: "soft", compileTime: true },
    invert: { type: "boolean", default: false },
    stops: { type: "ramp", default: [{ color: "--color-brand-500", at: 0 }, { color: "--color-neutral-900", at: 1 }] },
  },
  uses: ["color.ramp"],
  glsl: /* glsl */ `
vec4 effect(Ctx c) {
  float t = c.uv.x;
  if (p_distortion_on) t += sin(c.uv.y * 10.0) * p_distortion * 0.1;
  float v = 0.0;
  for (int i = 0; i < p_bands; i++) {
    v += step(float(i) / float(p_bands), t) / float(p_bands);
  }
  if (p_style == 1) v = floor(v * 4.0) / 4.0;
  if (p_invert) v = 1.0 - v;
  return vec4(rampColor(p_stops, p_stops_count, v), 1.0);
}
`,
});

/** One of each, for tests that walk every effect. */
export const allEffects: EffectDefinition[] = [mesh, gradient, rays, grain, vignette, swirl, ripple, blur, bloom, trail, circle, domainWarp, anchors, stepped];

let seq = 0;
/** A layer node, the way `readLayers` makes one. */
export function L(effect: EffectDefinition, props: Record<string, unknown> = {}, common: Partial<LayerCommon> & { id?: string } = {}, children?: LayerNode[]): LayerNode {
  const { id, ...rest } = common;
  const node: LayerNode = { id: id ?? `layer-${seq++}`, effect, props, common: { blend: "normal", opacity: 1, visible: true, ...rest } };
  if (children) node.children = children;
  return node;
}
