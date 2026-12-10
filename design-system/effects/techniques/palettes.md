# Palettes

Turning a number into a color: token ramps in OKLab, hue sweeps in OKLCh, and cosine palettes.

## What it draws

Nothing on its own: it is the color-mapping step of almost every look. A field (fbm, a warp, a metaball sum, a
distance) gives a number from 0 to 1; a palette decides what color that number is. In the
[look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) it is the `gradient-map` of
**흐르는 잉크** (flowing ink) and **메타볼** (metaballs), the two token colors of **레트로 디더** (retro dither),
and the hue sweep of **오로라 커튼** (aurora curtain). The catalog's `duotone`/`gradient-map` are built on it.

## The idea

There are three ways, and they differ in where the colors come from. A **token ramp** takes up to 8 token colors
with positions and interpolates between neighbours. Pottery passes tokens as OKLab, and interpolating there keeps
the midpoints as bright and saturated as the ends (RGB midpoints go grey). A **hue sweep** interpolates lightness,
chroma and hue separately (OKLCh), so a ramp from blue to yellow passes through green instead of grey; the hue must
take the short way round the circle. A **cosine palette** builds a whole smooth palette from twelve numbers,
`a + b · cos(2π(c · t + d))`: brightness, contrast, frequency and phase per channel. It is cheap and good for
iridescence, but it has no token colors, so derive `a` from a token and keep it for accents.

## Sketch

`generator` · `T1` · one pass (three bands: ramp, OKLCh sweep, cosine palette)

```ts
defineEffect({
  name: "palettes-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "A token ramp, an OKLCh sweep and a cosine palette", ko: "토큰 램프, OKLCh 색상 쓸기, 코사인 팔레트" },
  props: {
    stops: {
      type: "ramp",
      default: [
        { color: "--color-surface-inverse", at: 0 },
        { color: "--color-primary", at: 0.5 },
        { color: "--color-info", at: 1 },
      ],
    },
    stepped: { type: "boolean", default: false },
    ends: { type: "colors", default: ["--color-primary", "--color-warning"], min: 2, max: 2 },
    base: { type: "color", default: "--color-primary" },
    contrast: { type: "number", default: 0.35, range: [0, 0.5] },
    spread: { type: "number", default: 0.33, range: [0, 0.5] },
  },
  uses: ["color.ramp", "color.cosinePalette", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  float t = c.uv.x;
  vec3 rgb;
  if (c.uv.y > 0.66) {
    // Token ramp: stops arrive as OKLab (L, a, b, at); mixing there keeps midpoints vivid.
    rgb = color_oklabToLinear(color_ramp(t, p_stops, p_stops_count, p_stepped));
  } else if (c.uv.y > 0.33) {
    // OKLCh sweep between two tokens, taking the short way round the hue circle.
    vec3 a = color_oklabToOklch(p_ends[0].xyz);
    vec3 b = color_oklabToOklch(p_ends[1].xyz);
    float dh = b.z - a.z;
    dh -= 6.2831853 * floor(dh / 6.2831853 + 0.5);
    vec3 lch = vec3(mix(a.xy, b.xy, t), a.z + dh * t);
    rgb = color_oklabToLinear(color_oklchToOklab(lch));
  } else {
    // Cosine palette around a token: a = the token's display color, b = contrast, d = per-channel phase.
    vec3 a = color_oklabToSrgb(p_base.xyz);
    vec3 srgb = color_cosinePalette(t + c.time * 0.05, a, vec3(p_contrast), vec3(1.0), vec3(0.0, p_spread, 2.0 * p_spread));
    // Cosine palettes are display values: decode to linear before they leave the layer.
    rgb = color_srgbToLinear(clamp(srgb, 0.0, 1.0));
  }
  return vec4(rgb, 1.0);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `stops` | 2–8, positions ascending | The ramp. Put the darkest token at 0 when the field reads as depth. |
| `stepped` | boolean | Holds each stop's color: posterized bands (they alias at the band edges; soften the input). |
| `ends` | 2 tokens | The OKLCh sweep's ends. Both need chroma: a grey has no hue to sweep from. |
| `contrast` (b) | 0–0.5 | Cosine palette amplitude. Above 0.5 channels clip at 0 or 1. |
| `spread` (d) | 0–0.5 | Phase offset between channels. 0 is a single-hue pulse; 0.33 a full rainbow. |
| frequency (c) | 0.5–2 | Cycles over t (1 in the sketch). Above 2 the palette repeats visibly. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **9.9×**. `color.ramp` is
5.5× (up to 7 segment tests), `color.oklab` 1.9×, a cosine palette 1.1×. All T1.

- A ramp with 2–3 stops costs less than with 8; the loop is bounded at 8 and gated by the count.
- Converting per pixel is cheap, but converting the same token per pixel is waste: when a color is constant, keep it
  constant (the compiler hoists nothing for you across the loop).

## Common mistakes

- **Mixing in sRGB or linear RGB.** Midpoints go grey (complementary tokens) or too dark. Mix OKLab.
- **Hue the long way round.** Interpolating raw OKLCh hues from 350° to 10° sweeps through every hue. Wrap the
  difference into (−π, π] as the sketch does. The runtime's ramp prop sends OKLab, not unwrapped OKLCh, so
  `color_rampLch` needs stops you unwrap yourself.
- **Grey stops in OKLCh.** Chroma 0 has an arbitrary hue; the sweep from grey picks a random-looking color. Mix in
  OKLab when a stop is neutral.
- **Cosine palette as light.** Its values are display (sRGB-encoded); used as linear light they look too dark and
  too saturated. Decode with `color_srgbToLinear`.
- **Color literals.** `vec3(0.5)`, `vec3(0.0, 0.33, 0.67)` in an effect are hard-coded colors that ignore the theme;
  the compiler warns. Derive palettes from tokens and props.
- **Returning sRGB.** Layers pass linear RGB; the output stage encodes sRGB once. Encoding twice washes out.
- **Banding in stepped ramps or long dark ramps.** Stepped bands alias: blur the input or blend two lookups with
  `sdf_aastep`. Long dark ramps band in 8 bits; the output dither covers them.

## Combining

- Map [`fbm`](fbm.md), [`domain-warp`](domain-warp.md) or [`metaballs`](metaballs.md) fields through a ramp.
- Tint [`hash-cells`](hash-cells.md) ids or [`tri-warp`](tri-warp.md) folds with a cosine palette for iridescence.
- Two stops and a Bayer threshold make the retro two-tone ([`halftone-dither`](halftone-dither.md)).
- `color_hueRotate` turns a token's hue over time while keeping its lightness, for slow color cycling.

## Sources

- Björn Ottosson, "A perceptual color space for image processing" (OKLab, OKLCh): https://bottosson.github.io/posts/oklab/
- Inigo Quilez, "palettes": https://iquilezles.org/articles/palettes/
- CSS Color Module Level 4, interpolation and hue: https://www.w3.org/TR/css-color-4/#interpolation
