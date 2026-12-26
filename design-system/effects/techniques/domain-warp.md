# Domain warping

Noise whose coordinates are pushed around by more noise: marbled, liquid, ink-in-water shapes.

## What it draws

Swirling, folded fields that look fluid without simulating anything: ink spreading in water, marble, smoke
curling, a slow liquid backdrop. In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)
it is **흐르는 잉크** (flowing ink) and the field under **레트로 디더** (retro dither) and
**3D 물결 그라디언트** (3D wave gradient). The catalog's `flow-field` is built on it.

## The idea

Instead of reading fbm at `p`, read it at `p + amount · q(p)`, where `q` is a vector made of two more fbm calls.
The field is dragged along by itself, so straight noise turns into curls and folds. One level of this is
`noise_warp1` (3 fbm calls); doing it again with a second vector `r` built from the already-warped coordinates is
`noise_warp2` (5 calls) and gives the deep, layered folds. The intermediate vectors `q` and `r` are a free bonus:
they vary smoothly across the folds, so feeding their length or components into the color gives variety at no
extra cost. Because the field is soft and low-frequency, it can render at half resolution and be upscaled without
anyone seeing it: that is what tier T2 does.

## Sketch

`generator` · `T2` · a half-resolution field plus the composite (two passes)

```ts
defineEffect({
  name: "domain-warp-sketch",
  kind: "generator",
  tier: "T2",
  description: { en: "Two-level domain warp through a token ramp", ko: "토큰 램프로 칠한 2단 도메인 워프" },
  props: {
    stops: {
      type: "ramp",
      default: [
        { color: "--color-surface-inverse", at: 0 },
        { color: "--color-primary", at: 0.55 },
        { color: "--color-info", at: 1 },
      ],
    },
    scale: { type: "number", default: 2, range: [0.5, 5] },
    amount: { type: "number", default: 2, range: [0, 4] },
    speed: { type: "number", default: 0.04, range: [0, 0.3] },
  },
  uses: ["coord.aspect", "noise.warp2", "color.ramp", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect) * p_scale + vec2(c.time * p_speed, c.seed * 3.7);
  vec2 q, r;
  // Two levels, 4 octaves each: a T2 field renders at half resolution, so 5 octaves would be wasted.
  float n = noise_warp2(p, p_amount, 4, q, r);
  // The warp vectors are free color variation: reuse them instead of computing more noise.
  float t = clamp(n * n * 1.6 + 0.35 * length(q) - 0.1 * r.x, 0.0, 1.0);
  return vec4(color_oklabToLinear(color_ramp(t, p_stops, p_stops_count, false)), 1.0);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `scale` | 0.5–5 | Size of the folds. 1.5–3 reads as liquid; above 4 it turns into busy marble. |
| `amount` | 0–4 | How far the field is dragged. 0 is plain fbm, 1 gentle curls, 2–3 ink, 4 chaotic. |
| `speed` | 0–0.3 | Drift. Warped fields amplify motion: 0.02–0.06 already feels alive. |
| octaves | 3–4 | Per fbm call (a constant in the sketch). Half resolution hides the fifth. |
| `stops` | 2–8 | The ramp the result is painted with; put the dark token at 0 so folds read as depth. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **15.8×**. At full resolution
`noise.warp1` is 29.9× and `noise.warp2` 47.2× (5 octaves), so both are over T1's 24×; the compiler warns about them
in T0/T1 effects. As T2, the field renders at 0.5× (a quarter of the pixels) and is upscaled.

Bring it down in this order: octaves (4 → 3), warp levels (`warp2` → `warp1`), then a smaller field. A one-level
warp with 3 octaves is about 9 value-noise calls per pixel.

## Common mistakes

- **Declaring it T1.** The compiler warns and verify reports it; do not hide it by hand-writing the warp with `noise_fbm`
  calls: the cost is the same, and verify measures it.
- **Computing more noise for color.** Reuse `q` and `r`; another fbm for color doubles nothing but the cost.
- **Grain or fine lines inside the field.** The field is upscaled, so they blur. Put grain in a full-resolution
  layer above (`finish.grain` in a pointwise layer).
- **Fast animation.** The warp multiplies motion; a speed that looks calm on plain fbm boils when warped.
- **Banding in the dark folds.** The T2 field is RGBA16F, and the output dither covers the screen; do not add an
  8-bit intermediate.
- **Big coordinates.** As with fbm, keep `scale` and the drift modest so the noise stays precise.

## Combining

- Two-tone it with a Bayer threshold for **레트로 디더** ([`halftone-dither`](halftone-dither.md)).
- Paint it with a gradient map (the catalog's `gradient-map`) or a cosine palette ([`palettes`](palettes.md)).
- Put it on a tilted plane with `coord_perspective` for the 3D wave look; fade with depth.
- Use the warp vector `q` to bend another layer's coordinates (a `warp` layer) for liquid text.

## Sources

- Inigo Quilez, "Domain Warping": https://iquilezles.org/articles/warp/
- Inigo Quilez, "fBM": https://iquilezles.org/articles/fbm/
- The Book of Shaders, "Fractal Brownian Motion" (domain warping section): https://thebookofshaders.com/13/
