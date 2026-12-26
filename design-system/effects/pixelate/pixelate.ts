import { defineEffect, layer } from "@/lib/effects";

/**
 * Pixelate: splits the canvas into cells of `size` CSS px, centered on the canvas, and fills each with the
 * color the layers below have at the cell's center. `circle` draws each cell as a round dot (an LED wall);
 * `gap` leaves space between cells for the page to show through. Reading below at another pixel makes it a
 * gather: the layers below render to a texture first (one extra pass). Spec: effect.md.
 */
export const pixelate = defineEffect({
  name: "pixelate",
  kind: "gather",
  tier: "T1",
  edges: true,
  description: { en: "Big square or round pixels of the layers below", ko: "아래 레이어를 큰 네모 또는 둥근 픽셀로 바꾼다" },
  mood: ["retro", "pixel", "playful", "glitch"],
  props: {
    size: { type: "number", default: 12, range: [1, 64], step: 1, bindable: ["scroll", "intro", "scroll-velocity"] },
    shape: { type: "enum", options: ["square", "circle"], default: "square", compileTime: true },
    gap: { type: "number", default: 0, range: [0, 0.6], step: 0.01 },
  },
  uses: [],
  glsl: /* glsl */ `
const int SQUARE = 0;

vec4 effect(Ctx c, sampler2D below) {
  float s = max(p_size, 1.0);
  // Cells counted from the canvas center, so the grid is symmetric and a size change grows from the middle.
  vec2 origin = c.res * 0.5;
  vec2 mid = (floor((c.px - origin) / s) + 0.5) * s + origin;
  vec4 color = texture(below, clamp(mid / c.res, 0.0, 1.0));
  if (p_shape == SQUARE && p_gap <= 0.0) return color;
  vec2 local = (c.px - mid) / s;
  float d = p_shape == SQUARE ? max(abs(local.x), abs(local.y)) : length(local);
  float edge = 0.5 * (1.0 - p_gap);
  float aa = max(fwidth(d), 1e-4);
  return color * (1.0 - smoothstep(edge - aa, edge + aa, d));
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<Pixelate size={12} />` inside `<EffectCanvas>`, above the layers it pixelates. */
export const Pixelate = layer(pixelate);
