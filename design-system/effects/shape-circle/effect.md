# Shape: circle

A circle as a signed distance. On its own it draws white coverage; its use is as another layer's `mask`, as the
outline a material (`neon`, `liquid-metal`) reads through its `shape` prop, or joined with another shape through
`with`.

## What it draws

`sdf.circle`: the distance in CSS px from each pixel to the circle's outline, negative inside. The canvas turns a
shape's distance into coverage with a one-device-pixel antialiased edge, so the edge stays crisp at any size and
device pixel ratio. `with` names another shape layer to combine with: `union` (`sdf.smin`, rounded over `smooth`
px), `subtract` (this minus the other) or `intersect`.

Split: one shape. Techniques: signed distance functions, smooth minimum.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `center` | vec2 | `[0.5, 0.5]` | `pointer`, `scroll`, `intro` | The centre, in `units` |
| `radius` | 0–4096 | 0.25 | `pointer`, `scroll`, `intro` | In `uv` and `anchor` units, a fraction of the frame's shorter side; in `px`, CSS px |
| `units` | `uv`, `px`, `anchor` | `uv` | — | `uv`: 0–1 over the canvas, y up. `px`: CSS px from the canvas's bottom-left. `anchor`: `uv` over the box of the element marked `data-effect-anchor="<this layer's id>"` |
| `with` | a shape layer's id | — | — | Another shape to combine with. Part of the shader's structure: changing it recompiles |
| `combine` | `union`, `subtract`, `intersect` | `union` | — | How the two combine |
| `smooth` | 0–400 | 0 | `scroll`, `intro` | Width of the rounded join in CSS px; 0 is a hard edge |

`vec2` props take a `pointer` binding with `axis: "xy"`. A `scroll` or `intro` binding on a `vec2` gives one
number to both axes, so bind `radius` instead to grow or shrink the circle.

## Budget

Shape, tier T1, folded into the shader of the layer that reads it (no pass of its own). One distance per pixel.
It reads nothing that moves, so on its own it does not run a frame loop. `units="anchor"` measures the element's
box when the canvas mounts and on resize, never in the frame loop.

## Accessibility

A shape draws no content. With `units="anchor"`, the element it sits on stays in the DOM with its own text and
role.

## Use it

- As a `mask`: a portrait disc over a gradient, a porthole (`maskMode="invert"`).
- As the `shape` of `neon` or `liquid-metal`: a glowing ring, a metal coin.
- Joined with `smooth` to another circle or capsule: soft blobs that read as one form.

## When not to use

- For a plain round element: CSS `border-radius: 9999px` costs nothing.
- For many circles (a dot grid, particles): a generator with a hashed cell grid draws thousands in one call.
- To cut a photo or a DOM element: a mask here cuts only layers inside the same canvas. Use CSS `clip-path` or
  `mask-image` for page content.

## Sources

Written for Pottery from Inigo Quilez's articles "2D distance functions" and "Smooth minimum"
(iquilezles.org); no code was copied.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Inigo Quilez, "smooth minimum": https://iquilezles.org/articles/smin/
