# Reveal masks

A distance field that grows with progress and hides or shows what is below: circle wipes, edge wipes, dissolves.

## What it draws

Content (or another effect) appearing through an opening that grows as the page scrolls or the intro plays: a
circle opening from the center, a wipe from one edge, a ragged dissolve. In the
[look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) it is **스크롤 리빌 히어로** (scroll
reveal hero), with `ripple` driven by the same progress. The catalog's `reveal` is built on it.

## The idea

Pick a signed distance field for the opening: a circle around a point, a line for a wipe, any SDF from
[`sdf-ops`](sdf-ops.md). Move its edge with progress: grow the circle's radius, slide the line. Then turn the
distance into coverage with a soft edge and multiply the layer below by it (all four premultiplied channels, so the
hidden part does not block the page). Adding noise to the distance before the edge makes a dissolve whose edge stays
put while its shape breaks up; noise added in the units of the distance keeps the edge width constant. Make the
start and end exact: at progress 0 nothing shows, at 1 everything does, whatever the noise and softness, by
padding the range by their sizes. The runtime already eases `intro` and maps `scroll`; the mask should use the
progress linearly.

## Sketch

`pointwise` · `T1` · folds into the pass below

```ts
defineEffect({
  name: "reveal-masks-sketch",
  kind: "pointwise",
  tier: "T1",
  description: { en: "A circle opening with a dissolving edge", ko: "가장자리가 녹아드는 원형 열림" },
  props: {
    progress: { type: "number", default: 0.55, range: [0, 1], bindable: ["scroll", "intro"] },
    softness: { type: "number", default: 0.02, range: [0, 0.2] },
    ragged: { type: "number", default: 0.12, range: [0, 0.4] },
  },
  uses: ["coord.aspect", "sdf.circle", "noise.fbm"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c, vec4 below) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // Pad the range by the noise and the softness, so 0 hides everything and 1 shows everything.
  float pad = 0.5 * p_ragged + p_softness;
  float corner = 0.5 * length(vec2(max(c.aspect, 1.0 / c.aspect), 1.0));
  float radius = mix(-pad, corner + pad, p_progress);
  // The opening's distance field (swap for p.x for a wipe, or any SDF), broken up by noise in the same units.
  float d = sdf_circle(p, radius) + p_ragged * (noise_fbm(p * 6.0 + c.seed, 3) - 0.5);
  // A soft edge, never narrower than a pixel.
  float w = max(p_softness, fwidth(d));
  float shown = 1.0 - smoothstep(-w, w, d);
  // Scale all four premultiplied channels: the hidden part must not block the page.
  return below * shown;
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `progress` | 0–1 | How open the mask is. Bind it: `{ bind: "scroll", scene: "hero", to: [0, 1] }` or `{ bind: "intro", to: [0, 1] }`. |
| `softness` | 0–0.2 | Edge width in short-side units. 0 is one pixel; 0.05 a soft vignette-like edge. |
| `ragged` | 0–0.4 | Noise added to the distance. 0 is a clean circle; 0.1–0.2 a dissolve; above 0.3 islands appear. |
| shape | any SDF | The circle in the sketch; `p.x - edge` wipes from the left, `sdf_roundedBox` opens a panel. |

## Cost

Measured (with a backdrop layer below, whole canvas, 1280×720, SwiftShader, multiple of the flat baseline):
**9.2×**. The circle and the edge cost about 1×; the 3-octave fbm dissolve about 6×. A clean shape without
noise is almost free. Pointwise layers fold into the shader below, so the mask adds no pass.

- Drop the fbm for a clean wipe, or use one octave of `noise_value2` for a coarse dissolve.
- When progress is 1 for good (after the intro), hide the layer (`visible={false}`) so it costs nothing.

## Common mistakes

- **Easing the progress again.** The runtime eases `intro` already and the scroll binding has its own `ease`; a second
  ease makes the start sluggish.
- **Multiplying only rgb.** The hidden part still covers the page with alpha. Multiply all four channels.
- **A range that does not reach the ends.** Without the padding, ragged noise leaves specks at 0 or holes at 1, and
  the circle stops short of the corners on wide canvases.
- **`step` for the edge.** Aliased, and it crawls as the mask moves. Use a smooth edge at least `fwidth(d)` wide.
- **Frame-rate-dependent easing in `cpu`.** `p += (target − p) * 0.1` per frame runs twice as fast at 60 fps. Use the
  bindings, or `1 − exp(−dt/τ)` with `frame.dt`.
- **Animating the noise.** A dissolve whose noise moves over time boils at the edge. Keep the noise fixed (seeded) and
  move only the threshold.
- **Using the intro reveal for scroll.** `finish_applyReveal` applies the effect's declared intro reveal (`c.reveal`).
  A scroll-driven or custom-shaped reveal is its own layer, as here.

## Combining

- Over any generator: the reveal is a pointwise layer, so it folds into one pass with what is below.
- Use the same `progress` binding on a `ripple` warp for **스크롤 리빌 히어로**.
- Draw a bright rim on the opening with [`curve-glow`](curve-glow.md) using `d` as the distance.
- Mask with a shape layer instead (`mask` on another layer) when the opening is a text or a logo.

## Sources

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- The Book of Shaders, "Shapes": https://thebookofshaders.com/07/
- W3C, "CSS Masking Module Level 1" (mask semantics the layer follows): https://www.w3.org/TR/css-masking-1/
