import { anchorFrame, defineEffect, fieldLayout, fieldTextureAsync, findAnchor, layer, rasterText, textKey, type FieldLayout } from "@/lib/effects";

/** Longest side of the field texture, in texels; 2 texels per CSS px at most. */
const MAX_SIDE = 1024;

/**
 * Page text as a shape: the element marked `data-effect-anchor="<id>"` is drawn once with Canvas2D in its own
 * computed font, where the page lays it out, and turned into a distance field (preprocess, cached). The text stays
 * in the DOM for reading, selecting and assistive technology; while the canvas draws it the element carries
 * `data-effect-live`, so the page can hide its copy with CSS (`data-effect-live:text-transparent`: the letters go, the element, its selection and its focus ring stay).
 * Spec: effect.md.
 */
export const textMask = defineEffect({
  name: "text-mask",
  kind: "shape",
  tier: "T1",
  description: { en: "Page text as a shape: a mask or a material's outline, with the text kept in the DOM", ko: "페이지의 텍스트를 도형으로. 마스크나 재질의 윤곽선이 되고, 텍스트는 DOM에 그대로 남는다" },
  mood: ["editorial", "mask", "typographic"],
  props: {
    pad: {
      type: "number",
      default: 48,
      range: [4, 160],
      step: 1,
      description: { en: "CSS px around the text that the distance field covers: keep it at least twice a neon glow", ko: "거리장이 텍스트 둘레로 덮는 CSS px. 네온 글로우의 두 배 이상으로 둔다" },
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
      if (!el || !(el.textContent ?? "").trim()) return { extra: { frame: [0, 0, 0, 0], range: 1 } };
      const pad = props.pad as number;
      const layout = fieldLayout(anchorFrame(container, el), pad, MAX_SIDE);
      return { key: `${textKey(el, layout)}|${pad}`, extra: { frame: layout.frame, range: pad }, element: el, data: { el, layout } };
    },
    async make({ props, container }, measured) {
      const { el, layout } = measured.data as { el: Element; layout: FieldLayout };
      const coverage = await rasterText(container, el, layout);
      if (!coverage) throw new Error("no 2D canvas to draw the mask with");
      return { field: await fieldTextureAsync(coverage, layout.width, layout.height, layout.texel, props.pad as number) };
    },
  },
  glsl: /* glsl */ `
// Where c sits on the field texture (0–1); the field covers the text's box grown by pad.
vec2 onField(Ctx c) {
  return (c.px - x_frame.xy) / max(x_frame.zw, vec2(1.0));
}

float effect(Ctx c) {
  if (x_frame.z <= 0.0) return 1e5;
  vec2 q = onField(c);
  vec2 inside = clamp(q, 0.0, 1.0);
  // R holds the distance: 0.5 on the outline, ±range px at 0 and 1.
  float d = (texture(t_field, inside).r - 0.5) * 2.0 * x_range;
  // Past the field's edge: at least the range, plus the way out.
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

// The edge gradient for materials: 0 on the outline to 1 at the thickest part of a letter.
float edge(Ctx c) {
  vec2 q = onField(c);
  if (x_frame.z <= 0.0 || any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(1.0)))) return 0.0;
  return texture(t_field, q).g;
}
`,
  still: { frame: 0 },
  reveal: "none",
});

/** `<TextMask id="title" visible={false} />` with `<h1 data-effect-anchor="title">` in the same section. */
export const TextMask = layer(textMask);
