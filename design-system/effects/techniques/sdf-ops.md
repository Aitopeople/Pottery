# Signed-distance operations

Shapes as distance fields, combined with min, smooth min, repetition, outline and onion: blobs, grids, badges,
masks.

## What it draws

Crisp or gooey shapes at any size from a few lines of math: shapes that melt into each other, a repeated grid of
dots or tiles, outlines and concentric rings around any shape, rounded panels that match an element's
`border-radius`. In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응) SDFs make the
masks of **스크롤 리빌 히어로** (scroll reveal hero) and **네온 사인** (neon sign), and the shapes of the
catalog's `circle`, `ring`, `rounded-box` and `capsule`.

## The idea

A signed distance field returns, for each point, how far it is from the shape's edge: negative inside, positive
outside. Because it is a distance, everything else follows from plain arithmetic. The union of two shapes is
`min(a, b)`, the intersection `max(a, b)`, the subtraction `max(a, −b)`. A smooth minimum blends the two over a
width `k`, so shapes melt together. Folding space with `p − s · round(p / s)` makes one shape draw a whole grid.
`abs(d) − w` turns any shape into an outline of width `2w` ("onion"); doing it again makes concentric rings.
Turning the distance into coverage with a one-pixel `fwidth` edge (`sdf_fill`, `sdf_stroke`) keeps every edge
antialiased at any scale.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "sdf-ops-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "Smooth union, onion ring and a repeated dot grid", ko: "부드러운 합집합, 양파 고리, 반복 점 격자" },
  props: {
    colors: { type: "colors", default: ["--color-primary", "--color-line-strong"], min: 2, max: 2 },
    melt: { type: "number", default: 0.08, range: [0, 0.2] },
    spacing: { type: "number", default: 0.08, range: [0.03, 0.3] },
  },
  uses: ["coord.aspect", "sdf.circle", "sdf.roundedBox", "sdf.smin", "sdf.aastep", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
vec4 effect(Ctx c) {
  vec2 p = coord_aspect(c.uv, c.aspect);
  // Repetition: fold space into one cell, so one circle draws the whole grid.
  vec2 cell = p - p_spacing * round(p / p_spacing);
  float dots = sdf_circle(cell, p_spacing * 0.12);
  // Smooth union of a moving circle and a rounded box: they melt together over the blend width.
  float a = sdf_circle(p - vec2(0.2 * sin(c.time * 0.7), 0.0), 0.16);
  float b = sdf_roundedBox(p + vec2(0.12, 0.05), vec2(0.14, 0.09), 0.04);
  float blob = sdf_smin(a, b, p_melt);
  // Onion: |d| - w is an outline around any shape; here a ring 0.05 outside the blob.
  float ring = abs(blob - 0.05) - 0.006;
  // Union is min. Then coverage with a one-pixel edge.
  float fill = sdf_fill(min(blob, ring));
  float grid = sdf_fill(dots) * (1.0 - fill);
  vec3 rgb = color_oklabToLinear(mix(p_colors[1].xyz, p_colors[0].xyz, fill));
  float alpha = fill + 0.5 * grid;
  return vec4(rgb * alpha, alpha);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `melt` | 0 – half the smaller shape | Smooth-min width, in the units of the distances. 0 is a hard union; large values swallow small shapes. |
| `spacing` | 0.03–0.3 | Grid period. The repeated shape must fit inside one cell (radius < spacing/2) or neighbours cut it. |
| onion width | ≥ 1 px | Half the outline's thickness. Below a pixel the outline breaks up; `sdf_stroke` handles the minimum. |
| radii, half sizes | units of p | Sizes of the primitives. `sdf_roundedBox` takes half sizes and CSS-ordered corner radii. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **3.9×**. Every primitive and
operation here is about 1× (a length, a few min/max), so a dozen shapes still fit T1 easily.

- The cost is the number of primitives evaluated per pixel. Repetition is free: one shape, any number of copies.
- Shapes on a large canvas that only cover part of it can skip work with a cheap bound (`if (length(p) > R)`),
  but compute any `fwidth`-based edge before such a branch.

## Common mistakes

- **Scaling `p` to stretch a shape.** The result is no longer a distance; edges blur unevenly. Scale the shape's
  size instead, or divide the distance by the scale after scaling uniformly.
- **`step` for the edge.** Aliased: effect canvases have no MSAA. Use `sdf_fill`/`sdf_stroke`/`sdf_aastep`.
- **Mixing units.** A `k` in uv with distances in px melts nothing or everything. Shape layers return CSS px; build
  `p` from `c.px` there.
- **Expecting smooth min to be order-free.** The quadratic smin is not associative: three shapes blended in
  different orders differ slightly. Blend in a fixed order.
- **Repeating a shape larger than its cell.** It is cut at the cell border. Check the 3×3 neighbours (as
  `pattern_hashCells` does) or shrink it.
- **Subtraction as an exact distance.** `max(a, −b)` is a correct inside/outside test but underestimates the
  distance outside; fine for fills, wrong for constant-width glows.
- **Light theme.** A shape filled with a light token on a light page disappears. Pick tokens with contrast in both
  themes (`--color-primary`, `--color-line-strong`) or branch on `c.dark` and declare `themes: { light: "own" }`.

## Combining

- Use the shape as a mask (`id`, then `mask` on another layer) or as `d` for [`curve-glow`](curve-glow.md) neon.
- Grow a shape with progress for [`reveal-masks`](reveal-masks.md).
- Add noise to the distance (`d += k * (noise − 0.5)`) for hand-drawn or dissolving edges.
- `sdf_smin2` returns how much of b to mix: blend the two shapes' colors in OKLab with it.

## Sources

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
- Inigo Quilez, "distance functions" (operations: repetition, onion, rounding): https://iquilezles.org/articles/distfunctions/
- The Book of Shaders, "Shapes": https://thebookofshaders.com/07/
