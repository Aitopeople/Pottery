import { defineEffect, layer } from "@/lib/effects";

/** Time constant of the light's fade in and out as the pointer enters and leaves, in ms. */
const PRESENCE_TAU = 220;

/**
 * Cursor light: a soft light over the layers below that sits on the pointer and fades in while the pointer is over
 * the canvas: the pointer binding, packaged. The light brightens what is below (and glows faintly where nothing
 * is); its position follows the runtime's smoothed pointer, its strength eases in and out. With `follow={false}`
 * it is a still light at `position`, whose props take any binding. Without a fine pointer (touch) or under
 * reduced motion there is no pointer: the light rests at `position` with `idle` × `strength`, 0 by default, so
 * it draws nothing. Spec: effect.md.
 */
export const cursorLight = defineEffect({
  name: "cursor-light",
  kind: "pointwise",
  tier: "T1",
  description: { en: "A soft light that follows the pointer over the layers below", ko: "아래 레이어 위에서 포인터를 따라다니는 부드러운 빛" },
  mood: ["premium", "interactive", "calm", "glow"],
  props: {
    color: { type: "color", default: "--color-decor-glow", description: { en: "The light's color; the glow token or another strong one, since a subtle one turns dark in the dark theme", ko: "빛의 색. glow 토큰이나 다른 진한 토큰을 쓴다. subtle 토큰은 다크 테마에서 어두워진다" } },
    radius: { type: "number", default: 260, range: [20, 1200], step: 10, bindable: ["scroll", "intro"], description: { en: "Where the light ends, in CSS px", ko: "빛이 끝나는 거리(CSS px)" } },
    strength: { type: "number", default: 0.9, range: [0, 2], step: 0.05, bindable: ["pointer", "scroll", "intro"] },
    follow: { type: "boolean", default: true, description: { en: "Sit on the pointer; false holds the light at position", ko: "포인터 위에 놓인다. false면 position에 고정한다" } },
    position: { type: "vec2", default: [0.5, 0.6], bindable: ["pointer", "scroll", "intro"], description: { en: "Where the light rests, in uv (y up)", ko: "빛이 머무는 위치(uv, y 위쪽)" } },
    idle: { type: "number", default: 0, range: [0, 1], step: 0.05, description: { en: "Strength at rest with no pointer, as a fraction", ko: "포인터가 없을 때 쉬는 자리의 세기(비율)" } },
  },
  uses: ["color.oklab"],
  extra: { light: { type: "vec3" } },
  cpuInput: "pointer",
  cpu: (props, frame, state) => {
    const rest = props.position;
    if (!props.follow) return { light: [rest[0], rest[1], props.strength] };
    const has = frame.pointer[0] !== -1 || frame.pointer[1] !== -1;
    const k = 1 - Math.exp(-Math.max(0, frame.dt) / PRESENCE_TAU);
    let presence = (state.presence as number | undefined) ?? 0;
    presence += ((has ? 1 : 0) - presence) * k;
    if (presence < 1e-3) presence = 0;
    state.presence = presence;
    if (Math.abs((has ? 1 : 0) - presence) > 1e-3) frame.requestFrame?.();
    // While fading out, the light stays where the pointer left.
    if (has) state.at = [frame.pointer[0], frame.pointer[1]];
    const at = (state.at as [number, number] | undefined) ?? [rest[0], rest[1]];
    const x = rest[0] + (at[0] - rest[0]) * presence;
    const y = rest[1] + (at[1] - rest[1]) * presence;
    return { light: [x, y, props.strength * (props.idle + (1 - props.idle) * presence)] };
  },
  glsl: /* glsl */ `
vec4 effect(Ctx c, vec4 below) {
  if (x_light.z <= 0.0) return below;
  vec2 delta = c.px - x_light.xy * c.res;
  // Ends at the radius: a pool of light with an edge the eye can follow.
  float g = min(length(delta) / max(p_radius, 1.0), 1.0);
  float g3 = g * g * g;
  float f = exp(-3.4 * g * g) * (1.0 - g3 * g3);
  vec3 light = color_oklabToLinear(p_color.xyz) * f * x_light.z;
  // Brightens what is below (a multiply alone would leave a near-black surface black), and glows faintly where
  // nothing is. Light adds in linear RGB.
  vec3 rgb = below.rgb * (1.0 + 1.5 * light) + light * (0.25 * below.a + 0.3 * (1.0 - below.a));
  float glow = dot(light, vec3(0.2126, 0.7152, 0.0722)) * 0.3;
  return vec4(rgb, clamp(below.a + glow * (1.0 - below.a), 0.0, 1.0));
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<CursorLight />` above the layers it lights. */
export const CursorLight = layer(cursorLight);
