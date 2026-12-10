# Curve glow

Thin lines with a halo, drawn from the distance to a curve: neon lines, light threads, line waves.

## What it draws

Bright, antialiased strands that glow where they bend and cross: a bundle of waving lines, neon threads under a
heading, a sign outline. In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) it is
**선 다발** (line bundle) and the glow of **네온 사인** (neon sign). The catalog's `line-waves` and the `neon`
material are built on it.

## The idea

Any curve you can measure the distance to can glow. For each pixel compute the distance `d` to the curve, then
turn it into light in two parts: a crisp core of the line's width, antialiased with `fwidth` so it is one pixel
soft at any zoom, and a halo that falls off like `1/d`, so light builds up where curves meet. The halo is light,
not paint: add it in linear RGB, sum all curves first, and tone-map once so bright crossings roll off instead of
clipping. `pattern_sineDist` gives the distance to a sine wave (corrected for the slope); an SDF from
[`sdf-ops`](sdf-ops.md) works as well. On a light theme added light disappears, so draw the cores as ink instead.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "curve-glow-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Glowing sine lines, ink on light themes", ko: "빛나는 사인 곡선, 라이트 테마에서는 잉크" },
  props: {
    color: { type: "color", default: "--color-primary" },
    count: { type: "int", default: 5, range: [1, 8] },
    amplitude: { type: "number", default: 0.1, range: [0, 0.3] },
    glow: { type: "number", default: 0.3, range: [0, 2] },
    speed: { type: "number", default: 0.6, range: [0, 3] },
  },
  uses: ["coord.aspect", "pattern.curveGlow", "finish.tonemap", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
  themes: { light: "ink" },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  float light = 0.0;
  float core = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= p_count) break;
    float k = float(i);
    float d = pattern_sineDist(p - vec2(0.0, 0.05 * k - 0.1), p_amplitude, 4.0 + 0.7 * k, c.time * p_speed + 1.3 * k);
    // Sum the light of every line before mapping it: halos build up where lines cross.
    light += pattern_curveGlow(d, 0.004, p_glow);
    core = max(core, pattern_curveGlow(d, 0.004, 0.0));
  }
  vec3 rgb = color_oklabToLinear(p_color.xyz);
  // Dark theme: light, tone mapped once. Light theme: added light vanishes on white, so draw the cores as ink.
  vec3 glow = finish_reinhard(rgb * light);
  float a = c.dark > 0.5 ? clamp(max(glow.r, max(glow.g, glow.b)), 0.0, 1.0) : core;
  return c.dark > 0.5 ? vec4(glow, a) : vec4(rgb * core, core);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `count` | 1–8 | Lines. The loop is bounded at 8 and gated by the prop, so changing it does not recompile. |
| width | 0.002–0.02 | Core thickness in `coord_aspect` units (0.004 ≈ 2–3 px on a 700 px tall canvas). |
| `glow` | 0–2 | Halo strength. 0 is a plain line; 0.2–0.5 neon; above 1 the lines become a haze. |
| `amplitude` | 0–0.3 | Wave height. |
| `speed` | 0–3 | Phase speed; offsets per line keep them from moving in lockstep. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **9.4×**. One curve with its
glow is 1.6×; the cost is linear in the count (two `pattern_curveGlow` calls per line here: halo and core).

- Keep to 8 curves or fewer per pixel. Bundles of 24–72 lines (seen in published effects) belong in a T2 field or
  should be drawn with fewer, wider strokes.
- For a light-theme-only build, drop the halo call; for dark-only, drop the core call.

## Common mistakes

- **Clamping each line before adding.** The halos then cannot build up at crossings. Sum first, tone-map once.
- **Additive glow on a light theme.** White plus light is white: the lines vanish. Branch on `c.dark` (a uniform,
  so `fwidth` stays valid) and declare `themes: { light: "ink" }`: the compiler asks for the two together.
- **A fixed pixel width.** `smoothstep(0.0, 0.003, d)` is blurry on a large canvas and aliased on a small one. The
  chunk measures the pixel with `fwidth`.
- **`fwidth` after a non-uniform branch.** Compute the glow for every pixel, then choose.
- **Vertical distance to a steep curve.** The line thins on the slopes; `pattern_sineDist` corrects for the slope.
- **Tone mapping sRGB values.** Map linear light; the output stage encodes sRGB.
- **Halos that never end.** `1/d` reaches across the whole canvas, lifting the black level. A falloff or a small
  `glow` keeps the background dark.

## Combining

- Add a T2 bloom layer (`composite.mipBloom`) above for hot neon: **선 다발** at T2.
- Use an SDF from [`sdf-ops`](sdf-ops.md) (a rounded box, text) as `d` for a neon outline.
- Run the lines along [`ribbons`](ribbons.md) hems for an aurora with bright edges.
- Flicker the neon with `noise_hash11(int(c.time * 12.0))` per line for a failing tube.

## Sources

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "distance estimation" (dividing by the gradient): https://iquilezles.org/articles/distance/
- Erik Reinhard et al., "Photographic Tone Reproduction for Digital Images", SIGGRAPH 2002 (the tone curve):
  https://dl.acm.org/doi/10.1145/566654.566575
