# Inverse-distance-weighted color points

Mesh gradients: a few colored points drift around, and every pixel takes a weighted average of their colors,
heavier the closer each point is.

## What it draws

Soft color fields that flow into each other with no visible edges: the "blob" background behind a hero, an
app icon glow, a card that shifts color slowly. In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)
it is the generator of **메시 블롭** (mesh blob), the `mesh-gradient` under **신의 빛줄기 히어로** (god-ray
hero) and the tone source of **하프톤 인쇄** (halftone print). The catalog's `mesh-gradient` is built on it.

## The idea

Give each point a weight `1 / d^power`, where `d` is the pixel's distance to the point, and divide the weighted
sum of colors by the sum of weights. Near a point its own weight dominates, so the point's color shows pure;
between points the colors blend in proportion. `power` sets how far a point's color reaches: low powers make one
big wash, high powers make cells with soft borders. Average the colors in OKLab, not RGB, so the midpoints stay
vivid instead of turning grey. The points move on the CPU once per frame (a `cpu` step), never per pixel. A small
sine warp of the coordinates before weighting turns the round blobs into the flowing shapes people expect.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "idw-points-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Color points blended by inverse distance", ko: "역거리 가중으로 섞이는 색점" },
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-info", "--color-graphic-2", "--color-surface-inverse"], min: 2, max: 8 },
    power: { type: "number", default: 3.5, range: [1, 6] },
    warp: { type: "number", default: 0.08, range: [0, 0.2] },
    speed: { type: "number", default: 0.4, range: [0, 2] },
  },
  extra: { points: { type: "vec2[]", size: 8 } },
  // Once per frame: each point drifts on its own Lissajous path, in coord_aspect units.
  cpu: (props, frame) => ({
    points: props.colors.map((_, i) => {
      const t = frame.time * props.speed + i * 2.4;
      return [0.42 * Math.cos(t * 0.7 + i), 0.3 * Math.sin(t * 0.9 + 2 * i)];
    }),
  }),
  uses: ["coord.aspect", "pattern.idwPoints", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // A gentle sine warp before weighting: round blobs become flowing shapes.
  p += p_warp * sin(p.yx * 3.0 + c.time * 0.5);
  // Token colors arrive as OKLab, so the average is taken in OKLab. The loop reads the uniform arrays in place:
  // an array copied to a local or passed to a function is copied again for every pixel.
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 8; i++) {
    if (i >= p_colors_count) break;
    sum += pattern_idwPoint(p, x_points[i], p_colors[i].xyz, p_power);
  }
  return vec4(color_oklabToLinear(pattern_idwBlend(sum)), 1.0);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `colors` | 2–8 tokens | One point per color. Three to five reads as a mesh; two is a plain two-color wash. |
| `power` | 1–6 | Reach of each color. 2 is one soft wash, 3–4 the usual mesh, 5–6 cells with soft borders. |
| `warp` | 0–0.2 | Sine bend before weighting. 0 keeps round blobs; above 0.15 the shapes start to fold. |
| `speed` | 0–2 | How fast the points travel (in the `cpu` step). 0.2–0.6 is calm; above 1 it looks busy. |
| point paths | within ±0.5 | Keep points near the canvas: a point far outside still pulls its color into the edge. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **9.4×** with its four colors
(runs vary between 9× and 12×), 12.6× with six and 14.9× with eight, which is close to T1's limit of 16×. Without
the points the sketch is 2.4× (the warp, the OKLab conversion and the output stage); each point read from the
uniform arrays adds about 1.6×. `pattern.idwPoints` alone is 3.3× for six constant points. It is T1, with room for
a light layer on top at four points and almost none at eight.

- The cost grows with the number of points (one `pow` and one division each). Four points cost about three
  quarters of six.
- Read the uniform arrays inside the loop. Copying them into local arrays or passing them to a helper function
  makes a copy for every pixel: the same four points measured 16.8× that way.
- Do not move points with noise in the shader: that is per-pixel work for a per-frame value. Move them in `cpu`.
- The field is very smooth, so a T2 half-resolution field would not show; it is not worth the extra pass unless
  something expensive is stacked on top.

## Common mistakes

- **Averaging RGB.** Midpoints between complementary tokens go grey or muddy. Average OKLab (as `pattern_idwPoint`
  does with OKLab values) and convert once.
- **Banding in dark washes.** A slow dark gradient over a large area bands in 8 bits. The output dither handles it;
  do not add your own, and do not write the field to an 8-bit buffer without `finish_dither`.
- **Points too close together.** Two points within a few pixels make a pinch: the weights spike. Keep the paths
  apart or lower `power`.
- **A point exactly on a pixel.** The chunk guards `d = 0`; a hand-written version must too, or the pixel is NaN.
- **Frame-rate-dependent motion.** Move points by `frame.time`, never by adding a step per frame; at 30 fps the
  blobs would move half as fast as at 60.
- **Light theme.** A mesh of dark tokens on a light page is heavy. Pick tokens that are light in light themes
  (they resolve per theme), or lower the opacity.

## Combining

- Add [`fbm`](fbm.md) grain to the warp (`p += 0.05 * (noise_fbm(p * 4.0, 3) - 0.5)`) for an organic edge.
- Put [`polar-rays`](polar-rays.md) over it with `blend="screen"` for the god-ray hero.
- Feed it to [`halftone-dither`](halftone-dither.md) as the tone for a print look.
- The points can be the pointer: set one point from `frame.pointer` in `cpu` (convert uv to `coord_aspect` units).

## Sources

- Shepard, "A two-dimensional interpolation function for irregularly-spaced data", ACM 1968 — inverse distance
  weighting: https://dl.acm.org/doi/10.1145/800186.810616
- Björn Ottosson, "A perceptual color space for image processing" (OKLab): https://bottosson.github.io/posts/oklab/
- Paper Shaders' mesh gradient (Apache-2.0; studied for the power and the warp, not copied):
  https://shaders.paper.design/mesh-gradient
