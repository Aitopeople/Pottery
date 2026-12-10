# Hashed cells

A grid where each cell rolls its own dice: star fields, sparkles, dust, dot grids, confetti.

## What it draws

Many small, scattered points that look random but stay put from frame to frame: a star field with parallax, a
twinkling night sky, drifting dust over a photo, a dot grid that reacts to the pointer. In the
[look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) it is **별밭 워프** (star-field warp),
with scroll progress driving the speed. The catalog's `starfield` and `dot-field` are built on it.

## The idea

Divide the plane into unit cells with `floor`. Hash the integer cell coordinates to get a few random numbers per
cell: whether it holds a point, where in the cell the point sits, its size, its color and its twinkle phase.
Because the hash is of whole numbers, every pixel of a cell agrees, and the same cell gives the same star on every
frame and every GPU. A point near a cell border can spill into the neighbour, so `pattern_hashCells` checks the 3×3
neighbourhood and keeps the brightest. For tiny far stars that never leave their cell, one hash per pixel is
enough: keep each point inside the middle of its cell and skip the neighbours. Layers at different scales moving
at different speeds read as depth.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "hash-cells-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Two-depth star field with twinkle", ko: "반짝이는 두 겹 별밭" },
  props: {
    colors: { type: "colors", default: ["--color-fg", "--color-info"], min: 2, max: 2 },
    density: { type: "number", default: 0.3, range: [0, 1] },
    speed: { type: "number", default: 0.3, range: [0, 3], bindable: ["scroll", "scroll-velocity"] },
    twinkle: { type: "number", default: 2, range: [0, 6] },
  },
  uses: ["coord.aspect", "noise.hash", "pattern.hashCells", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // Wrap the drift so coordinates stay small however long the page is open.
  float drift = mod(c.time * p_speed, 200.0);
  // Near layer: points may cross cell borders, so search the 3×3 neighbourhood. The chunk has no seed: offset p.
  vec2 near = pattern_hashCells(p * 12.0 + vec2(drift, c.seed * 17.0), p_density * 0.5, 0.08, c.time * p_twinkle);
  // Far layer: points stay inside their own cell, so one hash per pixel is enough.
  vec2 q = p * 70.0 + vec2(drift * 0.3, 0.0);
  vec2 h = noise_hash22(ivec2(floor(q)) + ivec2(int(c.seed)));
  float px = length(fwidth(q));
  float d = length(fract(q) - 0.25 - 0.5 * h) / px;
  float far = step(h.y, p_density) * clamp(1.5 - d, 0.0, 1.0) * 0.6;
  float a = clamp(near.x + far, 0.0, 1.0);
  vec3 rgb = color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, near.y));
  return vec4(rgb * a, a);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `density` | 0–1 | Share of cells that hold a point. 0.1–0.4 is a sky; above 0.7 a regular dot grid. |
| scale | 8–120 | Cells per short side (12 near, 70 far in the sketch). Higher means smaller, denser points. |
| size | 0.02–0.4 | Point radius in cells (0.08 near). Above 0.4 points hit the 3×3 window and show square edges. |
| `speed` | 0–3 | Drift in cells per second. Bind it to scroll velocity for the warp-drive look. |
| `twinkle` | 0–6 | Twinkle rate. 1–3 is gentle; above 5 it flickers. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **13.7×**.
`pattern.hashCells` is 11.9× per layer (9 hashes, 9 lengths, 9 sin), so two full layers would be about 24× and
over T1. The far layer here costs one hash (about 1.2×).

- Use the 3×3 search only where points are big enough to cross borders; one-cell lookups for the tiny ones.
- More depth layers multiply the cost; one 3×3 layer plus a one-cell far layer, as here, is the T1
  budget.
- A regular dot grid (density 1, no jitter) needs no hash at all: `fract(p) - 0.5`.

## Common mistakes

- **`fract(sin(dot(cell, k)) * 43758.5)` as the hash.** It repeats and bands on mobile GPUs, and differs between
  GPUs; the compiler rejects it. Use `noise_hash22(ivec2(floor(q)))`.
- **Hashing continuous coordinates.** `noise_hash21(c.uv)` gives unrelated noise per pixel that flickers when the
  canvas resizes. Hash the cell (`floor`).
- **Sub-pixel points.** A point smaller than a pixel flickers as it moves. The chunk never draws smaller than about
  a pixel; a hand-written far layer measures the pixel with `fwidth` (as above).
- **`fwidth` in a branch.** Call `pattern_hashCells` for every pixel and use the result in the branch.
- **Unbounded drift.** `p * 70.0 + c.time * speed` grows until the cell-local position loses precision and stars
  jitter. Wrap it (`mod`) at a period the eye will not notice.
- **Forgetting the seed.** Two canvases look identical. Offset `p` (the chunk takes no seed) and add `int(c.seed)`
  to hashed cells.
- **Light theme.** Light points on a white page vanish. The sketch takes a foreground token (`--color-fg`) and
  coverage as alpha, so the stars become ink on light pages.

## Combining

- Bind `speed` to `scroll-velocity` and add `chromatic` above for **별밭 워프**.
- Rotate `p` slowly with `coord_rotate2` for a galaxy swirl; stronger near the center for a spiral.
- Push points away from the pointer: offset `p` by `normalize(p - ptr) * k * exp(-|p - ptr| / r)` before the cells.
- Tint by id with a cosine palette ([`palettes`](palettes.md)) for confetti.

## Sources

- The Book of Shaders, "Random" and "Cellular noise": https://thebookofshaders.com/10/ and
  https://thebookofshaders.com/12/
- Jarzynski & Olano, "Hash Functions for GPU Rendering", JCGT 2020: https://www.jcgt.org/published/0009/03/02/
- Nathan Reed, "Hash Functions for GPU Rendering" (summary): https://www.reedbeta.com/blog/hash-functions-for-gpu-rendering/
