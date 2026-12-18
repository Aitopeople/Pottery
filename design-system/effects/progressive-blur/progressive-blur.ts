import { defineEffect, layer } from "@/lib/effects";

/** Soften one edge of the layers below and keep the rest in focus. See effect.md. */
export const progressiveBlur = defineEffect({
  name: "progressive-blur",
  kind: "gather",
  tier: "T2",
  description: { en: "Soften one edge of the layers below and keep the rest in focus", ko: "아래 레이어의 한쪽 가장자리를 서서히 흐리게 하고 나머지는 선명하게 유지한다" },
  mood: ["soft", "depth", "focus", "glass"],
  input: { mipmaps: "linear" },
  props: {
    edge: { type: "enum", options: ["bottom", "top", "left", "right"], default: "bottom" },
    radius: { type: "number", default: 20, range: [0, 48], step: 0.5, bindable: ["scroll", "intro", "pointer"] },
    extent: { type: "number", default: 0.52, range: [0.05, 1], step: 0.01, bindable: ["scroll", "intro"] },
  },
  uses: [],
  glsl: /* glsl */ `
vec4 effect(Ctx c, sampler2D below) {
  float d = p_edge == 0 ? c.uv.y : p_edge == 1 ? 1.0 - c.uv.y : p_edge == 2 ? c.uv.x : 1.0 - c.uv.x;
  float r = p_radius * (1.0 - smoothstep(0.0, p_extent, d));
  vec2 size = vec2(textureSize(below, 0));
  if (r <= 0.0) return texelFetch(below, clamp(ivec2(c.uv * size), ivec2(0), ivec2(size) - 1), 0);

  // Sample a rotated cross in the premultiplied image. Both its offset and the
  // footprint grow continuously, including the first subpixel of the transition.
  float lod = log2(max(1.0, r * size.x / max(c.res.x, 1.0) * 0.86));
  vec2 stepUV = r / max(c.res, vec2(1.0));
  vec2 a = stepUV * vec2(0.54, 0.23);
  vec2 b = stepUV * vec2(-0.23, 0.54);
  vec4 horizontal = textureLod(below, c.uv - a, lod) + textureLod(below, c.uv + a, lod);
  vec4 vertical = textureLod(below, c.uv - b, lod) + textureLod(below, c.uv + b, lod);
  return (horizontal + vertical) * 0.25;
}
`,
  still: { frame: 0 },
  reveal: "none",
});

export const ProgressiveBlur = layer(progressiveBlur);
