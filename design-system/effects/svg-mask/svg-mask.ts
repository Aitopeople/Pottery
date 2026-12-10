import { anchorFrame, defineEffect, fieldLayout, fieldTextureAsync, findAnchor, layer, rasterSvg, svgSourceProblem, type FieldLayout } from "@/lib/effects";

/** The field is 512 texels on its longest side (plan §4.4), whatever the logo's size. */
const SIDE = 512;

/** A short hash of the SVG's markup or the image's address, for the cache key. */
function sourceKey(el: Element): string {
  const text = el.tagName.toLowerCase() === "svg" ? el.outerHTML : ((el as HTMLImageElement).currentSrc || (el as HTMLImageElement).src);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `${text.length}:${(h >>> 0).toString(16)}`;
}

/**
 * A same-origin SVG as a shape: an inline `<svg>` or a loaded same-origin `<img>` marked
 * `data-effect-anchor="<id>"` becomes a mask, then a 512² field texture once (preprocess, cached): the signed
 * distance and an edge gradient from a Poisson solve, the input `liquid-metal` and `neon` read. Nothing is fetched.
 * Spec: effect.md.
 */
export const svgMask = defineEffect({
  name: "svg-mask",
  kind: "shape",
  tier: "T1",
  description: { en: "A same-origin SVG logo as a shape, with an edge gradient for metal and neon", ko: "같은 출처의 SVG 로고를 도형으로. 금속과 네온이 읽는 엣지 그라디언트를 함께 만든다" },
  mood: ["brand", "mask", "logo"],
  props: {
    pad: {
      type: "number",
      default: 32,
      range: [4, 160],
      step: 1,
      description: { en: "CSS px around the logo that the distance field covers: keep it at least twice a neon glow", ko: "거리장이 로고 둘레로 덮는 CSS px. 네온 글로우의 두 배 이상으로 둔다" },
    },
    grow: { type: "number", default: 0, range: [-32, 64], step: 0.5, bindable: ["scroll", "intro", "pointer"], description: { en: "Moves the outline out (positive) or in, in CSS px", ko: "윤곽선을 바깥(양수)이나 안으로 옮기는 CSS px" } },
    with: { type: "shape", description: { en: "Another shape layer's id to combine with", ko: "합칠 다른 shape 레이어의 id" } },
    combine: { type: "enum", options: ["union", "subtract", "intersect"], default: "union" },
    smooth: { type: "number", default: 0, range: [0, 400], step: 1, bindable: ["scroll", "intro"] },
  },
  uses: ["sdf.smin"],
  extra: { frame: { type: "vec4" }, range: { type: "float" } },
  preprocess: {
    textures: ["field"],
    measure({ layer: id, props, container }) {
      const el = findAnchor(container, id);
      if (!el) return { extra: { frame: [0, 0, 0, 0], range: 1 } };
      const problem = svgSourceProblem(el);
      if (problem) throw new Error(`svg-mask "${id}": ${problem}`);
      const pad = props.pad as number;
      const layout = fieldLayout(anchorFrame(container, el), pad, SIDE, Infinity);
      return {
        key: `svg|${sourceKey(el)}|${layout.width}x${layout.height}|${pad}`,
        extra: { frame: layout.frame, range: pad },
        element: el,
        data: { el, layout },
      };
    },
    async make({ props }, measured) {
      const { el, layout } = measured.data as { el: Element; layout: FieldLayout };
      const pad = props.pad as number;
      const coverage = await rasterSvg(el, layout, pad);
      if (!coverage) throw new Error("no 2D canvas to draw the mask with");
      return { field: await fieldTextureAsync(coverage, layout.width, layout.height, layout.texel, pad) };
    },
  },
  glsl: /* glsl */ `
// Where c sits on the field texture (0–1); the field covers the logo's box grown by pad.
vec2 onField(Ctx c) {
  return (c.px - x_frame.xy) / max(x_frame.zw, vec2(1.0));
}

float effect(Ctx c) {
  if (x_frame.z <= 0.0) return 1e5;
  vec2 q = onField(c);
  vec2 inside = clamp(q, 0.0, 1.0);
  // R holds the distance: 0.5 on the outline, ±range px at 0 and 1.
  float d = (texture(t_field, inside).r - 0.5) * 2.0 * x_range;
  vec2 away = (q - inside) * x_frame.zw;
  if (dot(away, away) > 0.0) d = max(d, x_range) + length(away);
  d -= p_grow;
  float o = p_with(c);
  if (o > 1e4) return d;
  float k = max(p_smooth, 1e-3);
  if (p_combine == 0) return sdf_smin(d, o, k);
  if (p_combine == 1) return -sdf_smin(-d, o, k);
  return -sdf_smin(-d, -o, k);
}

// The edge gradient (a Poisson solve): 0 on the outline, rising smoothly to 1 at the logo's deepest point.
float edge(Ctx c) {
  vec2 q = onField(c);
  if (x_frame.z <= 0.0 || any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(1.0)))) return 0.0;
  return texture(t_field, q).g;
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<SvgMask id="logo" visible={false} />` with `<svg data-effect-anchor="logo">…</svg>` in the same section. */
export const SvgMask = layer(svgMask);
