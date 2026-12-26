import { defineEffect, layer } from "@/lib/effects";

/**
 * Trail: the pointer paints a stroke of token color that fades with time, over the layers below. A history
 * layer: each frame reads its own previous frame, moves it toward what is below now by `exp(-dt/τ)` (dt from the
 * clock, so the fade takes the same time at any frame rate), and paints the capsule from the last pointer position
 * to this one on top, up to the stronger of its ink and the ink already there. Where what is below moves, the trail
 * also carries its motion for τ, a short echo. Costs two passes of its own (what is below as a texture, and the
 * trail's own pair of buffers): opt in.
 * Nothing is painted without a fine pointer: on touch and under reduced motion it shows what is below unchanged.
 * Spec: effect.md.
 */
export const trail = defineEffect({
  name: "trail",
  kind: "history",
  tier: "T2",
  description: { en: "The pointer paints a fading stroke over the layers below", ko: "포인터가 아래 레이어 위에 서서히 사라지는 획을 그린다" },
  mood: ["playful", "interactive", "bold"],
  props: {
    color: { type: "color", default: "--color-primary" },
    width: { type: "number", default: 28, range: [2, 200], step: 1, bindable: ["scroll", "intro"], description: { en: "Stroke width in CSS px", ko: "획 굵기(CSS px)" } },
    fade: { type: "number", default: 700, range: [50, 5000], step: 10, description: { en: "τ: ms for the stroke to fade to 37 %", ko: "τ: 획이 37%로 옅어지는 ms" } },
    softness: { type: "number", default: 0.6, range: [0, 1], step: 0.05, description: { en: "How far the stroke's edge feathers inward", ko: "획 가장자리가 안쪽으로 번지는 정도" } },
  },
  uses: ["sdf.capsule", "color.oklab"],
  extra: { segment: { type: "vec4" }, on: { type: "float" }, decay: { type: "float" } },
  cpuInput: "pointer",
  cpu: (props, frame, state) => {
    const has = frame.pointer[0] >= 0 && frame.pointer[1] >= 0;
    const now: [number, number] | null = has ? [frame.pointer[0] * frame.res[0], frame.pointer[1] * frame.res[1]] : null;
    const last = state.last as [number, number] | null | undefined;
    state.last = now;
    const moved = now && last && Math.hypot(now[0] - last[0], now[1] - last[1]) > 0.01;
    const remaining = moved ? 5 * props.fade : Math.max(0, Number(state.remaining ?? 0) - frame.dt);
    state.remaining = remaining;
    if (remaining > 0) frame.requestFrame?.();
    const decay = remaining === 0 && state.fading ? 0 : Math.exp(-Math.max(0, frame.dt) / props.fade);
    state.fading = remaining > 0;
    if (!moved || !now || !last) return { segment: [-1e4, -1e4, -1e4, -1e4], on: 0, decay };
    return { segment: [last[0], last[1], now[0], now[1]], on: 1, decay };
  },
  glsl: /* glsl */ `
vec4 effect(Ctx c, sampler2D below, sampler2D prev) {
  vec4 now = texture(below, c.uv);
  vec4 was = texture(prev, c.uv);
  // The first frame, and the first after a resize, has no history yet: start from what is below.
  if (was.a <= 0.0 && now.a > 0.0) was = now;
  // The difference from what is below fades by exp(-dt/τ).
  vec4 base = now + (was - now) * x_decay;
  float r = 0.5 * p_width;
  float d = sdf_capsule(c.px, x_segment.xy, x_segment.zw, r);
  float ink = (1.0 - smoothstep(-r * p_softness, 1.0, d)) * x_on;
  vec4 paint = vec4(color_oklabToLinear(p_color.xyz), 1.0);
  // Consecutive capsules overlap: painting both would darken the soft edge at every joint. The ink already here is how
  // far the pixel is from what is below toward the paint; add only what brings it to the stronger of the two.
  vec4 reach = paint - now;
  float had = clamp(dot(base - now, reach) / max(dot(reach, reach), 1e-6), 0.0, 1.0);
  return mix(base, paint, clamp((ink - had) / max(1.0 - had, 1e-4), 0.0, 1.0));
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Trail />` above the layers it paints over. */
export const Trail = layer(trail);
