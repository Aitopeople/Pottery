import { defineEffect, layer } from "@/lib/effects";

/**
 * Plasma volume: a ray per pixel takes up to 40 steps through a twisted gyroid, short near the thin sheets where
 * the gyroid is near zero and long between them, gathering their glow inside a soft tube around `center`; the
 * light is tone mapped with tanh. The twist turns the ray's frame with depth (a second-order rotation per step,
 * no trig in the loop), and each ray's start is jittered by interleaved gradient noise so the steps do not band. In a light theme
 * the same light is drawn as ink. Marching costs too much at full resolution, so this is a T2 field.
 * Spec: effect.md.
 */
export const plasmaVolume = defineEffect({
  name: "plasma-volume",
  kind: "generator",
  tier: "T2",
  description: { en: "Glowing sheets of plasma twisting through depth", ko: "깊이 속에서 비틀리며 빛나는 플라즈마 막" },
  mood: ["dramatic", "futuristic", "energetic", "night"],
  props: {
    colors: { type: "colors", default: ["--color-graphic-1", "--color-graphic-2", "--color-graphic-3"], min: 1, max: 3 },
    density: { type: "number", default: 0.5, range: [0, 1], step: 0.01, bindable: ["scroll", "intro"] },
    twist: { type: "number", default: 0.4, range: [-1, 1], step: 0.01, bindable: ["pointer", "scroll"] },
    center: { type: "vec2", default: [0.5, 0.7], range: [-0.5, 1.5] },
    speed: { type: "number", default: 0.5, range: [0, 2], step: 0.01 },
  },
  uses: ["coord.aspect", "noise.ign", "color.oklab", "finish.tonemap", "finish.applyReveal"],
  glsl: /* glsl */ `
const int STEPS = 40;
const float SCALE = 3.2;

vec3 colorAt(int i) {
  return color_oklabToLinear(p_colors[min(i, max(p_colors_count, 1) - 1)].xyz);
}

vec4 effect(Ctx c) {
  float t = c.time * p_speed + c.seed * 7.0;
  vec2 p = coord_aspect(c.uv, c.aspect) - coord_aspect(p_center, c.aspect);
  vec3 rd = normalize(vec3(p * 1.3, 1.0));

  // The frame turns with depth (the twist): keep the ray's direction in that turning frame and rotate it by
  // the angle of each step, with a second-order rotation (no trig inside the loop).
  float turn = p_twist * 1.2;
  float z = 0.4 + 0.03 * noise_ign(gl_FragCoord.xy);
  float a0 = t * 0.12 + turn * z;
  vec2 v = mat2(cos(a0), sin(a0), -sin(a0), cos(a0)) * rd.xy;

  // Sheet half-thickness in field units, and the gain that makes one crossing about as bright as density asks.
  float k = mix(0.05, 0.16, p_density);
  float gain = mix(7.0, 16.0, p_density) / k;
  vec3 c0 = colorAt(0);
  vec3 c1 = colorAt(1);
  vec3 c2 = colorAt(2);
  vec3 light = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    vec2 xy = v * z;
    vec3 q = vec3(xy, z + t * 0.35) * SCALE;
    vec3 s = sin(q);
    vec3 co = cos(q.yzx + vec3(0.0, t * 0.2, 0.0));
    float d = abs(dot(s, co));
    // Steps shrink near a sheet and stretch between sheets, so thin sheets are never stepped over.
    float h = clamp(d * 0.17, 0.025, 0.25);
    float glow = k * k / (k * k + d * d);
    glow *= glow;
    float w = glow / (1.0 + 1.4 * dot(xy, xy)) * smoothstep(5.2, 2.2, z);
    vec3 col = mix(mix(c0, c1, 0.5 + 0.5 * s.x), c2, smoothstep(1.2, 3.8, z) * (0.6 + 0.4 * co.z));
    light += col * (w * h);
    z += h;
    if (z > 5.2) break;
    float th = turn * h;
    v = vec2(v.x - v.y * th, v.y + v.x * th) * (1.0 - 0.5 * th * th);
  }
  // A soft orb around the center: the volume glows there and fades out well before the canvas edges.
  light *= gain * 0.07 * smoothstep(0.62, 0.06, length(p));

  vec4 col;
  if (c.dark > 0.5) {
    vec3 rgb = finish_tanh(light);
    col = vec4(rgb, max(rgb.r, max(rgb.g, rgb.b)) * 0.85);
  } else {
    // Ink: the light's own color, deepened, with how much light there is as coverage.
    float lum = dot(light, vec3(0.2126, 0.7152, 0.0722));
    float ia = clamp(1.0 - exp(-lum * 2.2), 0.0, 0.85);
    vec3 hue = light / max(lum, 1e-4) * 0.3;
    col = vec4(min(hue, vec3(1.0)) * ia, ia);
  }
  return finish_applyReveal(col, c.reveal, FINISH_REVEAL_ALPHA, c.uv, c.aspect);
}
`,
  still: { frame: 1200 },
  firstFrameOffset: 4000,
  reveal: "alpha",
  themes: { light: "ink" },
});

/** `<PlasmaVolume colors={[…]} />` inside `<EffectCanvas>`: the one T2 layer of its viewport. */
export const PlasmaVolume = layer(plasmaVolume);
