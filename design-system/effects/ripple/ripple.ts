import { defineEffect, layer } from "@/lib/effects";

/**
 * Ripple: concentric waves that push the layers below in and out from a point. The waves travel outward with
 * time, fade with distance (`decay`) and stop at a front (`reach`), so binding `reach` to scroll or the intro
 * sends a ring out from the center. With `follow`, the center is the pointer while there is one. A warp:
 * it moves where the layers below are drawn, folded into their shader. Spec: effect.md.
 */
export const ripple = defineEffect({
  name: "ripple",
  kind: "warp",
  tier: "T1",
  description: { en: "Concentric waves pushing the layers below out from a point, the pointer or a scroll-driven front", ko: "한 점, 포인터 또는 스크롤이 미는 파면에서 아래 레이어를 밀어내는 동심 물결" },
  mood: ["water", "playful", "calm", "interactive"],
  timeInputs: ["speed"],
  props: {
    center: { type: "vec2", default: [0.5, 0.5], range: [0, 1] },
    follow: { type: "boolean", default: false },
    amplitude: { type: "number", default: 0.012, range: [0, 0.05], step: 0.001, bindable: ["scroll", "intro", "scroll-velocity"] },
    frequency: { type: "number", default: 14, range: [2, 60], step: 0.5 },
    speed: { type: "number", default: 0.4, range: [-2, 2], step: 0.05 },
    decay: { type: "number", default: 1.5, range: [0, 8], step: 0.1 },
    reach: { type: "number", default: 2, range: [0, 2], step: 0.01, bindable: ["scroll", "intro"] },
  },
  uses: ["coord.aspect"],
  glsl: /* glsl */ `
const float TAU = 6.2831853;
// Width of the soft edge at the wave front, in units of the short side.
const float FRONT = 0.12;

vec2 effect(Ctx c, vec2 uv) {
  vec2 origin = p_follow && c.pointer.x >= 0.0 ? c.pointer : p_center;
  // Aspect-correct space, so the rings stay round on any canvas.
  vec2 p = coord_aspect(uv, c.aspect);
  vec2 d = p - coord_aspect(origin, c.aspect);
  float r = length(d);
  if (r < 1e-4) return uv;
  float wave = sin((r * p_frequency - c.time * p_speed) * TAU);
  float envelope = exp(-p_decay * r) * (1.0 - smoothstep(p_reach - FRONT, p_reach, r));
  // Fade the push in over the first wave, so the center does not tear.
  envelope *= smoothstep(0.0, 1.0 / p_frequency, r);
  return coord_aspectInverse(p + d / r * wave * p_amplitude * envelope, c.aspect);
}
`,
  // The GLSL reads c.pointer only behind `follow`: without it the probe would say every ripple follows the pointer.
  pointerWhen: [{ props: { follow: true } }],
  still: { frame: 1200 },
  reveal: "none",
});

/** `<Ripple />` inside `<EffectCanvas>`, above the layers it moves. */
export const Ripple = layer(ripple);
